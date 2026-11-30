const { card, err } = require('../lib/ui');
const { adminsOf } = require('../lib/group');
const { jidNum } = require('../lib/utils');

// demotes every admin except the bot itself and the owner
module.exports = {
  name: 'demoteall', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply, meta, config }) => {
    const targets = adminsOf(meta).filter(p => !require('../lib/group').isBot(sock, p.id) && !config.owners.includes(jidNum(p.id)));
    if (!targets.length) return reply(err('No other admins to demote'));
    let ok = 0;
    for (const p of targets) { try { await sock.groupParticipantsUpdate(from, [p.id], 'demote'); ok++; } catch {} }
    await reply(card('DEMOTE ALL', [['Demoted', `${ok}/${targets.length}`]]));
  }
};
