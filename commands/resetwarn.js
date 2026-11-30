const { ok, err } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
const warns = require('../lib/warns');
module.exports = {
  name: 'resetwarn', alias: ['clearwarn', 'unwarn'], category: 'GROUP', group: true, admin: true,
  run: async ({ msg, args, from, reply, number }) => {
    if ((args[0] || '').toLowerCase() === 'all') { warns.reset(number, from, null); return reply(ok('All warnings in this group were cleared')); }
    const t = pickTargets(msg, args);
    if (!t.length) return reply(err('Reply to a member, mention them, or use .resetwarn all'));
    warns.reset(number, from, jidNum(t[0]));
    await reply(ok('Warnings cleared for @' + jidNum(t[0])), { mentions: [t[0]] });
  }
};
