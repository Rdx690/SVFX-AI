const { err } = require('../lib/ui');
const { findMedia, getType, unwrap } = require('../lib/utils');
const media = require('../lib/media');
const { sendAudio } = require('../lib/send');

// reply to a video (or any audio file) with .toaudio -> sent back as .opus
module.exports = {
  name: 'toaudio', alias: ['tomp3', 'extractaudio'], category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const target = findMedia(msg, ['videoMessage', 'audioMessage', 'documentMessage']);
    if (!target) return reply(err('Reply to a video or audio file'));
    const buf = await download(target);
    const mp3 = await media.toMp3(buf, 'bin').catch(e => { throw new Error('Could not extract audio: ' + e.message); });
    await sendAudio(sock, from, mp3, { quoted: msg });
  }
};
