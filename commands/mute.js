const { ok } = require('../lib/ui');
module.exports = {
  name: 'mute', alias: ['close'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => {
    await sock.groupSettingUpdate(from, 'announcement');
    await reply(ok('Group muted: only admins can send messages'));
  }
};
