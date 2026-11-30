const { card, err } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
const { findMember, isBot, invalidate } = require('../lib/group');

// .kick (reply) | .kick @user | .kick 92xxx
module.exports = {
  name: 'kick', alias: ['remove'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, args, from, reply, meta }) => {
    const targets = pickTargets(msg, args);
    if (!targets.length) return reply(err('Reply to a user message, or provide @user / number'));
    const rows = [];
    for (const t of targets) {
      if (isBot(sock, t)) { rows.push([`@${jidNum(t)}`, '⚠️ The bot cannot remove itself']); continue; }
      const m = findMember(meta, t);
      if (!m) { rows.push([`@${jidNum(t)}`, '⚠️ Not in this group']); continue; }
      try {
        const res = await sock.groupParticipantsUpdate(from, [m.id], 'remove');
        const st = String(res?.[0]?.status || '200');
        rows.push([`@${jidNum(m.id)}`, st === '200' ? '✅ Removed' : `❌ Failed (${st})`]);
      } catch (e) { rows.push([`@${jidNum(m.id)}`, `❌ ${e.message}`]); }
    }
    invalidate(sock, from);
    await reply(card('KICK', rows), { mentions: targets });
  }
};
