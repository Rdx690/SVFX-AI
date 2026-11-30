const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'archive', category: 'PERSONAL', self: true,
  run: async ({ sock, msg, from, reply }) => {
    try { await sock.chatModify({ archive: true, lastMessages: [{ key: msg.key, messageTimestamp: msg.messageTimestamp }] }, from); await reply(ok('Chat archived')); }
    catch (e) { await reply(err('Could not archive: ' + e.message)); }
  }
};
