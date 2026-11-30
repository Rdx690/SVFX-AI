const { card, err } = require('../lib/ui');
const { adminsOf, isBot } = require('../lib/group');
const { jidNum } = require('../lib/utils');

// .kickall confirm   -> removes every NON-admin member (admins, the bot and the owner are safe)
module.exports = {
  name: 'kickall', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, args, reply, meta, config, isOwner }) => {
    const adminIds = new Set(adminsOf(meta).map(p => jidNum(p.id)));
    const targets = meta.participants.filter(p => !adminIds.has(jidNum(p.id)) && !isBot(sock, p.id) && !config.owners.includes(jidNum(p.id)));
    if (!targets.length) return reply(err('No removable members (everyone left is an admin, the bot, or the owner)'));
    if ((args[0] || '').toLowerCase() !== 'confirm')
      return reply(card('KICK ALL', [['Would remove', targets.length + ' member(s)'], ['Confirm', `${config.prefix}kickall confirm`], ['Note', 'Admins, the bot and the owner are never removed']]));
    let ok = 0;
    for (const p of targets) { try { await sock.groupParticipantsUpdate(from, [p.id], 'remove'); ok++; } catch {} }
    await reply(card('KICK ALL', [['Removed', `${ok}/${targets.length}`]]));
  }
};
