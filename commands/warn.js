const { card, err } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
const { findMember, isAdminOf, isBot, invalidate } = require('../lib/group');
const warns = require('../lib/warns');

// .warn @user [reason]   (or reply)  -> at the limit (default 3) the member is removed
module.exports = {
  name: 'warn', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, msg, args, from, reply, meta, settings, number }) => {
    const isTag = (a) => /^@\d+$/.test(a) || /^\d{6,}$/.test(a);
    const t = pickTargets(msg, args.filter(isTag));
    if (!t.length) return reply(err('Reply to a member or mention them. Example: .warn @user spamming'));
    const target = t[0];
    if (isBot(sock, target)) return reply(err('I cannot warn myself'));
    if (isAdminOf(meta, [target])) return reply(err('You cannot warn a group admin'));
    const m = findMember(meta, target);
    if (!m) return reply(err('That person is not in this group'));
    const who = jidNum(m.id);
    const reason = args.filter(a => !isTag(a)).join(' ').trim() || 'no reason given';
    const limit = settings.getGroup(number, from).warnLimit || 3;
    const n = warns.add(number, from, who);
    if (n >= limit) {
      warns.reset(number, from, who);
      try { await sock.groupParticipantsUpdate(from, [m.id], 'remove'); invalidate(sock, from); } catch {}
      return reply(card('WARN', [['Member', '@' + who], ['Warnings', `${n}/${limit}`], ['Reason', reason], ['Action', '🚫 Removed from the group']]), { mentions: [m.id] });
    }
    await reply(card('WARN', [['Member', '@' + who], ['Warnings', `${n}/${limit}`], ['Reason', reason], ['Left', `${limit - n} more → removal`]]), { mentions: [m.id] });
  }
};
