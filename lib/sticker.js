const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

// ---------------------------------------------------------------- ffmpeg
function ffmpegPath() {
  for (const m of ['@ffmpeg-installer/ffmpeg', 'ffmpeg-static']) {
    try {
      const r = require(m);
      const p = typeof r === 'string' ? r : r.path;
      if (p && fs.existsSync(p)) return p;
    } catch {}
  }
  return 'ffmpeg'; // system ffmpeg
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    let err = '';
    let p;
    try { p = spawn(ffmpegPath(), ['-y', '-hide_banner', '-loglevel', 'error', ...args]); }
    catch (e) { return reject(new Error('ffmpeg is not available: ' + e.message)); }
    p.stderr.on('data', d => { err += d; });
    p.on('error', e => reject(new Error('ffmpeg is not available (' + e.message + '). Restart the bot so packages auto-install.')));
    p.on('close', c => c === 0 ? resolve() : reject(new Error('ffmpeg failed: ' + err.trim().split('\n').slice(-2).join(' '))));
  });
}

async function withTmp(input, ext, outExt, makeArgs) {
  const id = crypto.randomBytes(6).toString('hex');
  const a = path.join(os.tmpdir(), `gx_${id}.${ext}`);
  const b = path.join(os.tmpdir(), `gx_${id}_out.${outExt}`);
  fs.writeFileSync(a, input);
  try {
    await runFfmpeg(makeArgs(a, b));
    return fs.readFileSync(b);
  } finally {
    for (const f of [a, b]) { try { fs.unlinkSync(f); } catch {} }
  }
}

const getSharp = () => { try { return require('sharp'); } catch { return null; } };

// ---------------------------------------------------------------- WebP / EXIF
function readChunks(buf) {
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP')
    throw new Error('Not a WebP file');
  const chunks = [];
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    chunks.push({ id, data: buf.subarray(off + 8, off + 8 + size) });
    off += 8 + size + (size & 1);
  }
  return chunks;
}

function writeChunks(chunks) {
  const parts = [];
  for (const c of chunks) {
    const h = Buffer.alloc(8);
    h.write(c.id, 0, 'ascii');
    h.writeUInt32LE(c.data.length, 4);
    parts.push(h, c.data);
    if (c.data.length & 1) parts.push(Buffer.alloc(1));
  }
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(12);
  head.write('RIFF', 0, 'ascii');
  head.writeUInt32LE(body.length + 4, 4);
  head.write('WEBP', 8, 'ascii');
  return Buffer.concat([head, body]);
}

function dimensionsOf(chunk) {
  const d = chunk.data;
  if (chunk.id === 'VP8 ') return { w: d.readUInt16LE(6) & 0x3fff, h: d.readUInt16LE(8) & 0x3fff, alpha: false };
  if (chunk.id === 'VP8L') {
    const b1 = d[1], b2 = d[2], b3 = d[3], b4 = d[4];
    return { w: 1 + (b1 | ((b2 & 0x3f) << 8)), h: 1 + ((b2 >> 6) | (b3 << 2) | ((b4 & 0x0f) << 10)), alpha: !!((b4 >> 4) & 1) };
  }
  return null;
}

function makeExif(pack, author, emojis = []) {
  const json = {
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': String(pack || ''),
    'sticker-pack-publisher': String(author || ''),
    emojis
  };
  const attr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
  const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8');
  const exif = Buffer.concat([attr, jsonBuf]);
  exif.writeUIntLE(jsonBuf.length, 14, 4);
  return exif;
}

// Replace (or add) the EXIF chunk of a WebP
function setExif(webp, exif) {
  let chunks = readChunks(webp).filter(c => c.id !== 'EXIF');
  if (chunks[0] && chunks[0].id === 'VP8X') {
    const d = Buffer.from(chunks[0].data);
    d[0] |= 0x08;
    chunks[0] = { id: 'VP8X', data: d };
  } else {
    const img = chunks.find(c => c.id === 'VP8 ' || c.id === 'VP8L');
    const dim = img && dimensionsOf(img);
    if (!dim) throw new Error('Unsupported WebP layout');
    const vp8x = Buffer.alloc(10);
    vp8x[0] = 0x08 | ((dim.alpha || chunks.some(c => c.id === 'ALPH')) ? 0x10 : 0);
    vp8x.writeUIntLE(dim.w - 1, 4, 3);
    vp8x.writeUIntLE(dim.h - 1, 7, 3);
    chunks.unshift({ id: 'VP8X', data: vp8x });
  }
  chunks.push({ id: 'EXIF', data: exif });
  return writeChunks(chunks);
}

function getInfo(webp) {
  const chunks = readChunks(webp);
  const vp8x = chunks.find(c => c.id === 'VP8X');
  const animated = chunks.some(c => c.id === 'ANIM') || !!(vp8x && (vp8x.data[0] & 0x02));
  let pack = '', author = '';
  const ex = chunks.find(c => c.id === 'EXIF');
  if (ex) {
    try {
      const s = ex.data.toString('utf8');
      const j = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      pack = j['sticker-pack-name'] || '';
      author = j['sticker-pack-publisher'] || '';
    } catch {}
  }
  return { animated, pack, author, size: webp.length };
}

const addMeta = (webp, pack, author) => setExif(webp, makeExif(pack, author));

// ---------------------------------------------------------------- converters
const FIT = 'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000';
const CROP = 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=rgba';

async function imageToWebp(buf, crop) {
  const sharp = getSharp();
  if (sharp) {
    try {
      for (const q of [90, 70, 50, 30]) {
        const out = await sharp(buf).resize(512, 512, { fit: crop ? 'cover' : 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: q }).toBuffer();
        if (out.length <= 100 * 1024 || q === 30) return out;
      }
    } catch {}
  }
  for (const q of [80, 55, 35]) {
    const out = await withTmp(buf, 'img', 'webp', (i, o) => ['-i', i, '-vf', crop ? CROP : FIT, '-frames:v', '1', '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(q), o]);
    if (out.length <= 100 * 1024 || q === 35) return out;
  }
}

async function videoToWebp(buf, crop) {
  const tries = [{ q: 45, fps: 15 }, { q: 30, fps: 12 }, { q: 20, fps: 10 }, { q: 10, fps: 8 }];
  let out;
  for (const t of tries) {
    out = await withTmp(buf, 'vid', 'webp', (i, o) => ['-i', i, '-t', '8', '-vf', `fps=${t.fps},${crop ? CROP : FIT}`, '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(t.q), '-compression_level', '4', '-loop', '0', '-an', '-vsync', '0', o]);
    if (out.length <= 500 * 1024) break;
  }
  return out;
}

async function makeSticker(buf, { video = false, crop = false, pack = '', author = '' } = {}) {
  const webp = video ? await videoToWebp(buf, crop) : await imageToWebp(buf, crop);
  return addMeta(webp, pack, author);
}

async function webpToPng(buf) {
  const sharp = getSharp();
  if (sharp) { try { return await sharp(buf).png().toBuffer(); } catch {} }
  return withTmp(buf, 'webp', 'png', (i, o) => ['-i', i, '-frames:v', '1', o]);
}

async function webpToMp4(buf) {
  let src = buf, ext = 'webp';
  const sharp = getSharp();
  if (sharp) { try { src = await sharp(buf, { animated: true }).gif().toBuffer(); ext = 'gif'; } catch {} }
  return withTmp(src, ext, 'mp4', (i, o) => ['-i', i, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', o]);
}

module.exports = { makeSticker, addMeta, getInfo, makeExif, setExif, webpToPng, webpToMp4, ffmpegPath };

// pack / author from "Pack | Author" text, user settings, or defaults
function resolvePack(ctx, arg) {
  const u = ctx.settings.getUser(ctx.number);
  let pack, author;
  if (arg && arg.trim()) { const [a, b] = arg.split('|').map(x => x.trim()); pack = a; author = b || ''; }
  return {
    pack: pack !== undefined && pack !== '' ? pack : (u.stickerPack || ctx.settings.get().name),
    author: author !== undefined ? author : (u.stickerAuthor || 'Sticker')
  };
}
module.exports.resolvePack = resolvePack;
// does this media file have an audio stream? (used so speed/trim never build a filter graph that references a missing track)
function hasAudioStream(filePath) {
  try {
    const bin = ffmpegPath().replace(/ffmpeg(\.exe)?$/i, m => m.toLowerCase().includes('.exe') ? 'ffprobe.exe' : 'ffprobe');
    const r = spawnSync(bin === ffmpegPath() ? 'ffprobe' : bin, ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', filePath], { timeout: 8000 });
    if (r.status === 0) return r.stdout.toString().trim().length > 0;
  } catch {}
  try { const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', filePath], { timeout: 8000 }); return r.status === 0 && r.stdout.toString().trim().length > 0; }
  catch { return false; }
}

module.exports.withTmp = withTmp; module.exports.runFfmpeg = runFfmpeg; module.exports.hasAudioStream = hasAudioStream;
