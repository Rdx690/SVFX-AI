const { card } = require('../lib/ui');
module.exports = {
  name: 'link', alias: ['glink', 'invite'], category: 'GROUP', group: true, admin: true, botAdmin: true,
  run: async ({ sock, from, reply, meta }) => {
    const code = await sock.groupInviteCode(from);
    await reply(card('GROUP LINK', [['Group', meta.subject], ['Link', `https://chat.whatsapp.com/${code}`]]));
  }
};
