const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const sticker = require('../lib/sticker');

// reply to a video (or animated sticker) with .gif -> real .gif file
module.exports = {
  name: 'gif', alias: ['tovideogif', 'makegif'], category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['videoMessage', 'stickerMessage']);
    if (!target) return reply(err('Reply to a video or an animated sticker'));
    const buf = await download(target);
    const out = await sticker.withTmp(buf, 'bin', 'gif', (i, o) => ['-i', i, '-t', '10', '-vf', 'fps=12,scale=360:-1:flags=lanczos', o])
      .catch(e => { throw new Error('Could not create a GIF: ' + e.message); });
    await sock.sendMessage(from, { document: out, mimetype: 'image/gif', fileName: 'animation.gif', caption: `🎞️ ${(out.length / 1024).toFixed(0)} KB` }, { quoted: msg });
  }
};
