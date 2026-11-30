const { ok, err } = require('../lib/ui');
const { pickTargets, jidNum } = require('../lib/utils');
module.exports = {
  name: 'unban', category: 'OWNER', owner: true,
  run: async ({ msg, args, reply, settings, config }) => {
    const t = pickTargets(msg, args);
    if (!t.length) return reply(err('Reply to a user, mention them or provide a number'));
    const n = jidNum(t[0]);
    if (config.owners.includes(n)) return reply(err('You cannot unban an owner'));
    settings.unban(n);
    await reply(ok('+' + n + ' unbanned, can use the bot again'));
  }
};
