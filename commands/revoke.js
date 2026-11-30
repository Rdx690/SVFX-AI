const { ok } = require('../lib/ui');
module.exports = {
  name: 'revoke', alias: ['resetlink'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => {
    await sock.groupRevokeInvite(from);
    await reply(ok('Group link has been reset. Use .link to get the new one'));
  }
};
