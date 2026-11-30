const { ok, err } = require('../lib/ui');
const { getQuoted } = require('../lib/utils');
const { isBot } = require('../lib/group');
// reply to a message with .star
module.exports = {
  name: 'star', category: 'PERSONAL', self: true,
  run: async ({ sock, msg, from, reply }) => {
    const q = getQuoted(msg);
    if (!q) return reply(err('Reply to the message first'));
    try {
      await sock.chatModify({ star: { messages: [{ id: q.key.id, fromMe: q.key.participant ? isBot(sock, q.key.participant) : false }], star: true } }, from);
      await reply(ok('Message starred'));
    } catch (e) { await reply(err('Could not do that: ' + e.message)); }
  }
};
