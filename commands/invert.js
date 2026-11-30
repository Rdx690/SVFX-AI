const { err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');

// Invert an image's colors
module.exports = {
  name: 'invert', category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['imageMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image or sticker'));
    let sharp; try { sharp = require('sharp'); } catch { return reply(err('The image library is not installed yet; restart the bot once so it can auto-install.')); }
    const buf = await download(target);
    let img = sharp(buf).rotate();
    img = img.negate({ alpha: false });
    const out = await img.jpeg({ quality: 90 }).toBuffer();
    await sock.sendMessage(from, { image: out }, { quoted: msg });
  }
};
