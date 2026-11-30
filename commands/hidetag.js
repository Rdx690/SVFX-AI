const { err } = require('../lib/ui');
const { quotedText } = require('../lib/utils');
module.exports = {
  name: 'hidetag', alias: ['htag'], category: 'GROUP', group: true, admin: true,
  run: async ({ sock, msg, from, text, meta, reply }) => {
    const t = (text || quotedText(msg)).trim();
    if (!t) return reply(err('Type a message or reply to a text'));
    await sock.sendMessage(from, { text: t, mentions: meta.participants.map(p => p.id) });
  }
};
