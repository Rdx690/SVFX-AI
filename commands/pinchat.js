const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'pinchat', category: 'PERSONAL', self: true,
  run: async ({ sock, from, reply }) => {
    try { await sock.chatModify({ pin: true }, from); await reply(ok('Chat pinned (WhatsApp allows 3 pinned chats)')); }
    catch (e) { await reply(err('Could not do that: ' + e.message)); }
  }
};
