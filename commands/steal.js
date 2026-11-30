const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

// .steal [Pack | Author] - reply to any sticker to re-pack it with your pack name / author
module.exports = {
  name: 'steal', alias: ['take', 'wm'], category: 'STICKER',
  run: async (ctx) => {
    const { sock, msg, from, text, reply, download } = ctx;
    const target = findMedia(msg, ['stickerMessage', 'imageMessage', 'videoMessage']);
    if (!target) return reply(err('Reply to a sticker. Example: .steal My Pack | My Name'));
    const t = getType(unwrap(target.message));
    const { pack, author } = stk.resolvePack(ctx, text);
    const buf = await download(target);
    const out = t === 'stickerMessage' ? stk.addMeta(buf, pack, author) : await stk.makeSticker(buf, { video: t === 'videoMessage', pack, author });
    await sock.sendMessage(from, { sticker: out }, { quoted: msg });
  }
};
