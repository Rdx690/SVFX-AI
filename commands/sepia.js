const { err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');

// Give an image a warm vintage tone
module.exports = {
  name: 'sepia', category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['imageMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image or sticker'));
    let sharp; try { sharp = require('sharp'); } catch { return reply(err('The image library is not installed yet; restart the bot once so it can auto-install.')); }
    const buf = await download(target);
    let img = sharp(buf).rotate();
    img = img.recomb([[0.393,0.769,0.189],[0.349,0.686,0.168],[0.272,0.534,0.131]]);
    const out = await img.jpeg({ quality: 90 }).toBuffer();
    await sock.sendMessage(from, { image: out }, { quoted: msg });
  }
};
