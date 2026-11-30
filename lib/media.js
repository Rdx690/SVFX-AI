const sticker = require('./sticker');

// Detect real file type from the first bytes (CDN content-types are unreliable)
function sniff(b) {
  if (!b || b.length < 12) return { kind: 'unknown' };
  const s = (a, z) => b.toString('latin1', a, z);
  if (s(4, 8) === 'ftyp') return /^(M4A |M4B |F4A )/.test(s(8, 12)) ? { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' } : { kind: 'video', mime: 'video/mp4', ext: 'mp4' };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: 'video', mime: 'video/webm', ext: 'webm', convert: true };
  if (s(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' };
  if (s(0, 4) === 'OggS') return { kind: 'audio', mime: 'audio/ogg; codecs=opus', ext: 'ogg' };
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WAVE') return { kind: 'audio', mime: 'audio/wav', ext: 'wav', convert: true };
  if (b[0] === 0xff && b[1] === 0xd8) return { kind: 'image', mime: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && s(1, 4) === 'PNG') return { kind: 'image', mime: 'image/png', ext: 'png' };
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP') return { kind: 'image', mime: 'image/webp', ext: 'webp' };
  if (s(0, 3) === 'GIF') return { kind: 'gif', mime: 'image/gif', ext: 'gif' };
  const head = b.toString('utf8', 0, 200).trim().toLowerCase();
  if (head.startsWith('#extm3u')) return { kind: 'hls' };
  if (head.startsWith('<') || head.startsWith('{')) return { kind: 'text' };
  return { kind: 'unknown' };
}

// ffmpeg conversions
const toMp4 = (buf, ext = 'bin') => sticker.withTmp(buf, ext, 'mp4', (i, o) => [
  '-i', i, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p',
  '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', o]);

const toMp3 = (buf, ext = 'bin') => sticker.withTmp(buf, ext, 'mp3', (i, o) => ['-i', i, '-vn', '-c:a', 'libmp3lame', '-q:a', '4', o]);

// HLS (.m3u8) playlist url -> mp4
const hlsToMp4 = (url) => sticker.withTmp(Buffer.alloc(0), 'txt', 'mp4', (_i, o) => ['-i', url, '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-t', '600', o]);

// Normalise a downloaded file so WhatsApp plays it: returns { kind, buffer, mime }
async function normalise(buffer, want) {
  let info = sniff(buffer);
  if (info.kind === 'gif') { buffer = await toMp4(buffer, 'gif'); info = { kind: 'video', mime: 'video/mp4', ext: 'mp4' }; }
  if (info.kind === 'video' && info.convert) { buffer = await toMp4(buffer, info.ext); info = { kind: 'video', mime: 'video/mp4', ext: 'mp4' }; }
  if (info.kind === 'audio' && info.convert) { buffer = await toMp3(buffer, info.ext); info = { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' }; }
  if (want === 'audio' && info.kind === 'video') { buffer = await toMp3(buffer, info.ext); info = { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' }; }
  return { kind: info.kind, buffer, mime: info.mime, ext: info.ext };
}

// any audio -> Opus in an Ogg container (the .opus format WhatsApp plays everywhere)
async function toOpus(buf, { bitrate = '96k', mono = false } = {}) {
  const sn = sniff(buf);
  if (sn.kind === 'audio' && /ogg/.test(sn.mime || '')) return buf;            // already ogg/opus
  return sticker.withTmp(buf, sn.ext || 'bin', 'ogg', (i, o) => ['-i', i, '-vn', '-c:a', 'libopus', '-b:a', bitrate, ...(mono ? ['-ac', '1'] : []), '-f', 'ogg', o]);
}

// cut [start, end] seconds (or start + duration) out of audio/video
async function trim(buf, ext, start, duration, isVideo) {
  const args = (i, o) => ['-ss', String(start), '-i', i, '-t', String(duration), ...(isVideo ? ['-c', 'copy'] : ['-c:a', 'libmp3lame', '-q:a', '3']), o];
  try { return await sticker.withTmp(buf, ext, isVideo ? 'mp4' : 'mp3', args); }
  catch {                                                                     // stream copy can fail on some containers: re-encode
    return sticker.withTmp(buf, ext, isVideo ? 'mp4' : 'mp3', (i, o) => ['-ss', String(start), '-i', i, '-t', String(duration),
      ...(isVideo ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-c:a', 'aac'] : ['-c:a', 'libmp3lame', '-q:a', '3']), o]);
  }
}

// change playback speed (0.5x - 3x), keeping pitch correct for audio
function atempoChain(factor) {
  const chain = [];                                                          // ffmpeg's atempo only accepts 0.5-2.0 per filter, so chain it
  let f = factor;
  while (f > 2) { chain.push('atempo=2.0'); f /= 2; }
  while (f < 0.5) { chain.push('atempo=0.5'); f /= 0.5; }
  chain.push(`atempo=${f.toFixed(3)}`);
  return chain.join(',');
}

async function changeSpeed(buf, ext, factor, isVideo) {
  if (!isVideo) return sticker.withTmp(buf, ext, 'mp3', (i, o) => ['-i', i, '-filter:a', atempoChain(factor), '-c:a', 'libmp3lame', '-q:a', '3', o]);
  return sticker.withTmp(buf, ext, 'mp4', (i, o) => {
    const hasAudio = sticker.hasAudioStream(i);
    return hasAudio
      ? ['-i', i, '-filter_complex', `[0:v]setpts=${(1 / factor).toFixed(4)}*PTS[v];[0:a]${atempoChain(factor)}[a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-c:a', 'aac', o]
      : ['-i', i, '-vf', `setpts=${(1 / factor).toFixed(4)}*PTS`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-an', o];
  });
}

// shrink a file for easier sharing
async function compressVideo(buf, ext, crf = 32) {
  return sticker.withTmp(buf, ext, 'mp4', (i, o) => ['-i', i, '-vf', 'scale=\'min(640,iw)\':-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-c:a', 'aac', '-b:a', '96k', o]);
}

module.exports = { sniff, normalise, toMp4, toMp3, toOpus, trim, changeSpeed, compressVideo, hlsToMp4 };
