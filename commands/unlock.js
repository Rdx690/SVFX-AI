const { ok } = require('../lib/ui');
module.exports = { name: 'unlock', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => { await sock.groupSettingUpdate(from, 'unlocked'); await reply(ok('Group info unlocked: everyone can edit')); } };
