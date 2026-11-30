const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const media = require('../lib/media');
const { sendAudio } = require('../lib/send');

// .trim 0 10        -> first 10 seconds, from 0s
// .trim 5 15        -> seconds 5 to 15
// reply to a video or audio file
module.exports = {
  name: 'trim', alias: ['cut'], category: 'TOOLS',
  run: async ({ sock, msg, args, from, reply, download, config }) => {
    const target = findMedia(msg, ['videoMessage', 'audioMessage']);
    if (!target) return reply(err('Reply to a video or audio file'));
    const a = parseFloat(args[0]), b = parseFloat(args[1]);
    if (isNaN(a) || isNaN(b) || b <= a) return reply(err(`Use: ${config.prefix}trim <start seconds> <end seconds>\nExample: ${config.prefix}trim 5 15`));
    if (b - a > 300) return reply(err('Maximum clip length is 300 seconds'));
    const t = getType(unwrap(target.message));
    const isVideo = t === 'videoMessage';
    const buf = await download(target);
    const out = await media.trim(buf, isVideo ? 'mp4' : 'bin', a, b - a, isVideo).catch(e => { throw new Error('Could not trim that file: ' + e.message); });
    if (isVideo) await sock.sendMessage(from, { video: out, caption: `✂️ ${a}s – ${b}s` }, { quoted: msg });
    else await sendAudio(sock, from, out, { quoted: msg });
  }
};
