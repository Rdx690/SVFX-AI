const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'setbio', alias: ['setabout'], category: 'OWNER', self: true,
  run: async ({ sock, text, reply }) => {
    if (!text) return reply(err('Provide a bio text'));
    await sock.updateProfileStatus(text);
    await reply(ok('Bio updated'));
  }
};
