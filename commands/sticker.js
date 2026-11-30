const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const stk = require('../lib/sticker');

// .sticker [Pack | Author]  - reply to (or send with caption) an image / video / GIF
module.exports = {
  name: 'sticker', alias: ['s', 'stiker', 'stick'], category: 'STICKER',
  run: async (ctx) => {
    const { sock, msg, from, text, reply, download } = ctx;
    const target = findMedia(msg, ['imageMessage', 'videoMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to an image, video or GIF (or send one with .sticker as the caption)'));
    const t = getType(unwrap(target.message));
    const { pack, author } = stk.resolvePack(ctx, text);
    if (t === 'videoMessage' && Number(unwrap(target.message).videoMessage.seconds || 0) > 60) return reply(err('Video is too long (max 60 seconds)'));
    const buf = await download(target);
    const out = t === 'stickerMessage' ? stk.addMeta(buf, pack, author) : await stk.makeSticker(buf, { video: t === 'videoMessage', pack, author });
    await sock.sendMessage(from, { sticker: out }, { quoted: msg });
  }
};
