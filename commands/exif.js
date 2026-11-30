const { card, err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const media = require('../lib/media');

module.exports = {
  name: 'exif', alias: ['imageinfo', 'metadata2'], category: 'TOOLS',
  run: async ({ msg, reply, download }) => {
    const target = findMedia(msg, ['imageMessage', 'videoMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image, video or sticker'));
    const buf = await download(target);
    const sn = media.sniff(buf);
    const rows = [['Type', sn.kind], ['Format', sn.mime || 'unknown'], ['Size', (buf.length / 1024).toFixed(1) + ' KB']];
    const sharp = (() => { try { return require('sharp'); } catch { return null; } })();
    if (sharp && sn.kind === 'image') {
      try {
        const m = await sharp(buf).metadata();
        rows.push(['Dimensions', `${m.width} × ${m.height}`], ['Color space', m.space || '-'], ['Channels', m.channels], ['Alpha', m.hasAlpha ? 'Yes' : 'No'], ['Density', m.density ? m.density + ' dpi' : '-']);
        if (m.exif) rows.push(['EXIF data', 'Present (' + m.exif.length + ' bytes)']);
      } catch {}
    }
    await reply(card('EXIF / METADATA', rows));
  }
};
