const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'approval', alias: ['joinapproval'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, args, reply, config }) => {
    const v = (args[0] || '').toLowerCase();
    if (v !== 'on' && v !== 'off') return reply(err(`Use: ${config.prefix}approval on | off`));
    await sock.groupJoinApprovalMode(from, v);
    await reply(ok(`Join approval ${v === 'on' ? 'enabled' : 'disabled'}`));
  }
};
