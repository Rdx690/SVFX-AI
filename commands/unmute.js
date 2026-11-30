const { ok } = require('../lib/ui');
module.exports = {
  name: 'unmute', alias: ['open'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply }) => {
    await sock.groupSettingUpdate(from, 'not_announcement');
    await reply(ok('Group unmuted: everyone can send messages'));
  }
};
