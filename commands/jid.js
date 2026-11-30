const { card } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
module.exports = {
  name: 'jid', category: 'TOOLS',
  run: async ({ msg, args, from, senderJid, reply, isGroup }) => {
    const t = pickTargets(msg, args);
    const rows = [[isGroup ? 'Group JID' : 'Chat JID', from], ['Your JID', senderJid]];
    t.forEach((j, i) => rows.push([t.length > 1 ? `User ${i + 1}` : 'User JID', j]));
    if (msg.key.participantAlt) rows.push(['Alt JID', msg.key.participantAlt]);
    else if (msg.key.remoteJidAlt) rows.push(['Alt JID', msg.key.remoteJidAlt]);
    await reply(card('JID', rows));
  }
};
