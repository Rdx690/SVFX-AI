const { ok } = require('../lib/ui');
module.exports = { name: 'lock', category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => { await sock.groupSettingUpdate(from, 'locked'); await reply(ok('Group info locked: only admins can edit name, picture and description')); } };
