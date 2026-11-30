const { card, err } = require('../lib/ui');
const { getQuoted, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

module.exports = {
  name: 'sinfo', alias: ['stickerinfo'], category: 'STICKER',
  run: async ({ msg, reply, download }) => {
    const q = getQuoted(msg);
    if (!q || getType(unwrap(q.message)) !== 'stickerMessage') return reply(err('Reply to a sticker'));
    const i = stk.getInfo(await download(q));
    await reply(card('STICKER INFO', [['Pack', i.pack || '(none)'], ['Author', i.author || '(none)'], ['Animated', i.animated ? 'Yes' : 'No'], ['Size', (i.size / 1024).toFixed(1) + ' KB']]));
  }
};
