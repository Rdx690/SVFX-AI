const media = require('./media');

// Songs are always sent as .opus (audio/ogg; codecs=opus). Falls back to the original file if ffmpeg fails.
async function sendAudio(sock, jid, buffer, { ptt = false, quoted, bitrate } = {}) {
  let out = buffer, mimetype = media.sniff(buffer).mime || 'audio/mpeg';
  try { out = await media.toOpus(buffer, { bitrate: bitrate || (ptt ? '32k' : '96k'), mono: ptt }); mimetype = 'audio/ogg; codecs=opus'; }
  catch (e) { console.log('  ! opus conversion failed, sending original audio:', e.message); }
  return sock.sendMessage(jid, { audio: out, mimetype, ptt: !!ptt }, quoted ? { quoted } : {});
}

// files: [{ kind, buffer, mime, ext }]
async function sendFiles(sock, jid, files, caption = '', quoted) {
  const o = quoted ? { quoted } : {};
  let first = true;
  for (const f of files) {
    const cap = first ? caption : '';
    first = false;
    if (f.kind === 'video') await sock.sendMessage(jid, { video: f.buffer, caption: cap, mimetype: 'video/mp4' }, o);
    else if (f.kind === 'audio') {
      if (cap) await sock.sendMessage(jid, { text: cap }, o);
      await sendAudio(sock, jid, f.buffer, { quoted });
    } else if (f.kind === 'image') await sock.sendMessage(jid, { image: f.buffer, caption: cap }, o);
    else await sock.sendMessage(jid, { document: f.buffer, mimetype: f.mime || 'application/octet-stream', fileName: `media.${f.ext || 'bin'}`, caption: cap }, o);
  }
}

module.exports = { sendAudio, sendFiles };
