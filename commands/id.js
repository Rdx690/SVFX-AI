const { card, tag } = require('../lib/ui');
module.exports = {
  name: 'id', alias: ['jid'], desc: 'User aur chat ID',
  run: async ({ reply, senderJid, from }) => {
    await reply(card('ID INFO', [['User', tag(senderJid)], ['Chat', from], ['Type', from.endsWith('@g.us') ? 'Group' : 'Private']]), { mentions: [senderJid] });
  }
};
