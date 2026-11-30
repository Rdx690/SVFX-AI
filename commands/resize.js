const { err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');
// .resize 512x512   (reply to an image)
module.exports = {
  name: 'resize', category: 'TOOLS',
  run: async ({ sock, msg, args, from, reply, download, config }) => {
    const target = findMedia(msg, ['imageMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image or sticker'));
    const m = (args[0] || '').match(/^(\d{1,4})x(\d{1,4})$/i);
    if (!m) return reply(err(`Use: ${config.prefix}resize 512x512`));
    const w = Math.min(2000, +m[1]), h = Math.min(2000, +m[2]);
    let sharp; try { sharp = require('sharp'); } catch { return reply(err('The image library is not installed yet; restart the bot once so it can auto-install.')); }
    const buf = await download(target);
    const out = await sharp(buf).resize(w, h, { fit: 'fill' }).jpeg({ quality: 90 }).toBuffer();
    await sock.sendMessage(from, { image: out, caption: `${w}×${h}` }, { quoted: msg });
  }
};
