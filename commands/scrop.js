const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

// .scrop [Pack | Author] - same as .sticker but fills the whole square (center crop)
module.exports = {
  name: 'scrop', alias: ['stickercrop', 'sfull'], category: 'STICKER',
  run: async (ctx) => {
    const { sock, msg, from, text, reply, download } = ctx;
    const target = findMedia(msg, ['imageMessage', 'videoMessage']);
    if (!target) return reply(err('Reply to an image or video'));
    const t = getType(unwrap(target.message));
    const { pack, author } = stk.resolvePack(ctx, text);
    const out = await stk.makeSticker(await download(target), { video: t === 'videoMessage', crop: true, pack, author });
    await sock.sendMessage(from, { sticker: out }, { quoted: msg });
  }
};
