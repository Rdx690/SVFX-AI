const { card, err } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
const { findMember, invalidate } = require('../lib/group');

module.exports = {
  name: 'promote', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, args, from, reply, meta }) => {
    const targets = pickTargets(msg, args);
    if (!targets.length) return reply(err('Reply to a user, or provide @user / number'));
    const rows = [];
    for (const t of targets) {
      const m = findMember(meta, t);
      if (!m) { rows.push([`@${jidNum(t)}`, '⚠️ Not in this group']); continue; }
      try {
        await sock.groupParticipantsUpdate(from, [m.id], 'promote');
        rows.push([`@${jidNum(m.id)}`, '✅ Done']);
      } catch (e) { rows.push([`@${jidNum(m.id)}`, `❌ ${e.message}`]); }
    }
    invalidate(sock, from);
    await reply(card('PROMOTE', rows), { mentions: targets });
  }
};
