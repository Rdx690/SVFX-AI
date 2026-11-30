const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'unpinchat', category: 'PERSONAL', self: true,
  run: async ({ sock, from, reply }) => {
    try { await sock.chatModify({ pin: false }, from); await reply(ok('Chat unpinned')); }
    catch (e) { await reply(err('Could not do that: ' + e.message)); }
  }
};
