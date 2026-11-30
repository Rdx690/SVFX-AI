const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const sticker = require('../lib/sticker');

// reply to a short video (max 60s) with .circle -> round video note (PTV)
module.exports = {
  name: 'circle', alias: ['round', 'ptv', 'videonote'], category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['videoMessage']);
    if (!target) return reply(err('Reply to a video'));
    const secs = Number(unwrap(target.message).videoMessage?.seconds || 0);
    if (secs > 60) return reply(err('Video must be 60 seconds or shorter'));
    const buf = await download(target);
    const square = await sticker.withTmp(buf, 'mp4', 'mp4', (i, o) => ['-i', i, '-t', '60', '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=480:480", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-c:a', 'aac', o])
      .catch(e => { throw new Error('Could not process that video: ' + e.message); });
    await sock.sendMessage(from, { video: square, ptv: true }, { quoted: msg });
  }
};
