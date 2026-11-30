const { err } = require('../lib/ui');
const { getContext } = require('../lib/utils');
const { isBot } = require('../lib/group');
module.exports = {
  name: 'del', alias: ['delete'], category: 'GROUP',
  run: async ({ sock, msg, from, reply, isGroup, isBotAdmin, meta }) => {
    const c = getContext(msg);
    if (!c?.stanzaId) return reply(err('Reply to the message you want to delete'));
    const mine = c.participant ? isBot(sock, c.participant) : false;
    const key = { remoteJid: from, id: c.stanzaId, fromMe: mine, ...(c.participant ? { participant: c.participant } : {}) };
    await sock.sendMessage(from, { delete: key });
  }
};
