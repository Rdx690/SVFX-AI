const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'unarchive', category: 'PERSONAL', self: true,
  run: async ({ sock, msg, from, reply }) => {
    try { await sock.chatModify({ archive: false, lastMessages: [{ key: msg.key, messageTimestamp: msg.messageTimestamp }] }, from); await reply(ok('Chat unarchived')); }
    catch (e) { await reply(err('Could not unarchive: ' + e.message)); }
  }
};
