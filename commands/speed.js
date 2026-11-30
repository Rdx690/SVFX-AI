const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const media = require('../lib/media');
const { sendAudio } = require('../lib/send');

// .speed 1.5   (0.5x - 3x) -> reply to a video or audio file
module.exports = {
  name: 'speed', alias: ['faster', 'slower'], category: 'TOOLS',
  run: async ({ sock, msg, args, from, reply, download, config }) => {
    const target = findMedia(msg, ['videoMessage', 'audioMessage']);
    if (!target) return reply(err('Reply to a video or audio file'));
    const f = parseFloat(args[0]);
    if (!f || f < 0.5 || f > 3) return reply(err(`Use: ${config.prefix}speed 1.5   (between 0.5 and 3)`));
    const t = getType(unwrap(target.message));
    const isVideo = t === 'videoMessage';
    const buf = await download(target);
    const out = await media.changeSpeed(buf, isVideo ? 'mp4' : 'bin', f, isVideo).catch(e => { throw new Error('Could not change the speed: ' + e.message); });
    if (isVideo) await sock.sendMessage(from, { video: out, caption: `${f}x speed` }, { quoted: msg });
    else await sendAudio(sock, from, out, { quoted: msg });
  }
};
