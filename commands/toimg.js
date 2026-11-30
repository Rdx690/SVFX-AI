const { err } = require('../lib/ui');
const { getQuoted, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

module.exports = {
  name: 'toimg', alias: ['toimage', 'stickertoimg'], category: 'STICKER',
  run: async ({ sock, msg, from, reply, download }) => {
    const q = getQuoted(msg);
    if (!q || getType(unwrap(q.message)) !== 'stickerMessage') return reply(err('Reply to a sticker'));
    const png = await stk.webpToPng(await download(q));
    await sock.sendMessage(from, { image: png, caption: '' }, { quoted: msg });
  }
};
