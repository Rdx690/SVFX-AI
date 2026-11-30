const { ok, err } = require('../lib/ui');
const MAP = { off: 0, '24h': 86400, '7d': 604800, '90d': 7776000 };
module.exports = {
  name: 'disappear', alias: ['ephemeral'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, args, reply, config }) => {
    const v = (args[0] || '').toLowerCase();
    if (!(v in MAP)) return reply(err(`Use: ${config.prefix}disappear 24h | 7d | 90d | off`));
    await sock.groupToggleEphemeral(from, MAP[v]);
    await reply(ok(v === 'off' ? 'Disappearing messages turned off' : `Disappearing messages set to ${v}`));
  }
};
