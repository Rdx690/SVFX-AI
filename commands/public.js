const { card } = require('../lib/ui');
// .public -> everyone can use commands again
module.exports = {
  name: 'public', category: 'PROTECTION', self: true,
  run: async ({ settings, number, reply }) => {
    settings.setUser(number, 'mode', 'public');
    await reply(card('PUBLIC MODE', [['Status', '🌐 ON'], ['Who can use', 'Everyone']]));
  }
};
