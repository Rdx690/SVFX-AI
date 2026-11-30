const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'join', category: 'OWNER', owner: true,
  run: async ({ sock, text, reply }) => {
    const m = text.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/i);
    if (!m) return reply(err('Group invite link do'));
    await sock.groupAcceptInvite(m[1]);
    await reply(ok('Joined the group'));
  }
};
