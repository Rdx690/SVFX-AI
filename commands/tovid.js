const { err } = require('../lib/ui');
const { getQuoted, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

module.exports = {
  name: 'tovid', alias: ['togif', 'tomp4'], category: 'STICKER',
  run: async ({ sock, msg, from, reply, download }) => {
    const q = getQuoted(msg);
    if (!q || getType(unwrap(q.message)) !== 'stickerMessage') return reply(err('Reply to an animated sticker'));
    const buf = await download(q);
    if (!stk.getInfo(buf).animated) return reply(err('That sticker is not animated. Use .toimg instead'));
    const mp4 = await stk.webpToMp4(buf);
    await sock.sendMessage(from, { video: mp4, gifPlayback: true, caption: '' }, { quoted: msg });
  }
};
