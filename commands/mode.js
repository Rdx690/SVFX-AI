const { card, err } = require('../lib/ui');
// .mode public | private  - private: only the owner and paired users can use commands (same as .private / .public)
module.exports = {
  name: 'mode', category: 'OWNER', self: true,
  run: async ({ args, reply, settings, number, config }) => {
    const a = (args[0] || '').toLowerCase();
    if (a === 'public' || a === 'private') settings.setUser(number, 'mode', a);
    else if (a) return reply(err(`Use: ${config.prefix}mode public | private`));
    await reply(card('MODE', [['Current', settings.getUser(number).mode === 'private' ? '🔒 Private (owner + paired users)' : '🌐 Public (everyone)']]));
  }
};
