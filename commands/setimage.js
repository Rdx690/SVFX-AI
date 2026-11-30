const fs = require('fs');
const path = require('path');
const { ok, err } = require('../lib/ui');
const { findMedia } = require('../lib/utils');
// .setimage <link>  or reply to an image
module.exports = {
  name: 'setimage', alias: ['botimage'], category: 'SETTINGS', self: true,
  run: async ({ msg, text, settings, number, reply, download, config }) => {
    if (/^https?:\/\//i.test(text)) {
      const scope = settings.setBrand(number, 'image', text.trim());
      return reply(ok(scope === 'global' ? 'Global bot image updated' : 'Your bot image updated'));
    }
    const target = findMedia(msg, ['imageMessage']);
    if (!target) return reply(err(`Use: ${config.prefix}setimage <link> or reply to an image`));
    const file = path.join(settings.dir, `image_${number}.jpg`);
    fs.writeFileSync(file, await download(target));
    const scope = settings.setBrand(number, 'image', file);
    await reply(ok(scope === 'global' ? 'Global bot image updated' : 'Your bot image updated'));
  }
};
