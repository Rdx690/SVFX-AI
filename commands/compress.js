const { card, err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const media = require('../lib/media');
const sticker = require('../lib/sticker');

// reply to an image or video with .compress to shrink its file size
module.exports = {
  name: 'compress', alias: ['shrink'], category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['imageMessage', 'videoMessage']);
    if (!target) return reply(err('Reply to an image or video'));
    const t = getType(unwrap(target.message));
    const buf = await download(target);
    if (t === 'videoMessage') {
      const out = await media.compressVideo(buf, 'mp4').catch(e => { throw new Error('Could not compress that video: ' + e.message); });
      return sock.sendMessage(from, { video: out, caption: `📦 ${(buf.length / 1048576).toFixed(1)} MB → ${(out.length / 1048576).toFixed(1)} MB` }, { quoted: msg });
    }
    const sharp = (() => { try { return require('sharp'); } catch { return null; } })();
    let out = buf;
    if (sharp) { for (const q of [70, 50, 35]) { out = await sharp(buf).resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: q }).toBuffer(); if (out.length < buf.length * 0.8 || q === 35) break; } }
    else out = await sticker.withTmp(buf, 'img', 'jpg', (i, o) => ['-i', i, '-vf', 'scale=\'min(1280,iw)\':-2', '-q:v', '5', o]);
    await sock.sendMessage(from, { image: out, caption: `📦 ${(buf.length / 1024).toFixed(0)} KB → ${(out.length / 1024).toFixed(0)} KB` }, { quoted: msg });
  }
};
