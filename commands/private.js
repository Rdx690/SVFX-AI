const { card } = require('../lib/ui');
// .private  -> only the owner and users who have paired the bot can use commands
module.exports = {
  name: 'private', alias: ['onlypaired'], category: 'PROTECTION', self: true,
  run: async ({ settings, number, reply, config }) => {
    settings.setUser(number, 'mode', 'private');
    await reply(card('PRIVATE MODE', [['Status', '🔒 ON'], ['Who can use', 'Owner + paired users only'], ['Undo', `${config.prefix}public`]]));
  }
};
