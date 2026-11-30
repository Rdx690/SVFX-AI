const { err } = require('../lib/ui');
const { getQuoted, unwrap, getType } = require('../lib/utils');
module.exports = {
  name: 'vv', alias: ['viewonce', 'reveal'], category: 'TOOLS',
  run: async ({ sock, msg, from, reply, download }) => {
    const q = getQuoted(msg);
    if (!q) return reply(err('Reply to a view-once photo or video'));
    const m = unwrap(q.message), t = getType(m);
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(t)) return reply(err('That is not a media message'));
    const buf = await download(q);
    const c = m[t];
    if (t === 'imageMessage') await sock.sendMessage(from, { image: buf, caption: c.caption || '' }, { quoted: msg });
    else if (t === 'videoMessage') await sock.sendMessage(from, { video: buf, caption: c.caption || '' }, { quoted: msg });
    else await sock.sendMessage(from, { audio: buf, mimetype: c.mimetype || 'audio/ogg; codecs=opus', ptt: !!c.ptt }, { quoted: msg });
  }
};
