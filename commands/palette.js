const { card, err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');

// dominant colors of a replied image
module.exports = {
  name: 'palette', alias: ['colors', 'dominant'], category: 'TOOLS',
  run: async ({ msg, reply, download }) => {
    const target = findMedia(msg, ['imageMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image or sticker'));
    let sharp; try { sharp = require('sharp'); } catch { return reply(err('The image library is not installed yet; restart the bot once so it can auto-install.')); }
    const buf = await download(target);
    const SIZE = 48;
    const { data } = await sharp(buf).resize(SIZE, SIZE, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i] >> 4, g = data[i + 1] >> 4, b = data[i + 2] >> 4;         // 4-bit buckets per channel
      const k = (r << 8) | (g << 4) | b;
      buckets.set(k, (buckets.get(k) || 0) + 1);
    }
    const top = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const total = [...buckets.values()].reduce((a, b) => a + b, 0);
    const rows = top.map(([k, n]) => {
      const r = ((k >> 8) & 0xf) * 17, g = ((k >> 4) & 0xf) * 17, b = (k & 0xf) * 17;
      const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      return [hex, `${Math.round(n / total * 100)}%`];
    });
    await reply(card('COLOR PALETTE', rows));
  }
};
