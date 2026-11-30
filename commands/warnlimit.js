const { card, err } = require('../lib/ui');
module.exports = {
  name: 'warnlimit', category: 'GROUP', group: true, admin: true,
  run: async ({ args, from, reply, settings, number, config }) => {
    if (args[0]) {
      const n = parseInt(args[0], 10);
      if (!n || n < 2 || n > 10) return reply(err(`Use: ${config.prefix}warnlimit 3   (between 2 and 10)`));
      settings.setGroup(number, from, 'warnLimit', n);
    }
    await reply(card('WARN LIMIT', [['Members are removed at', settings.getGroup(number, from).warnLimit + ' warnings']]));
  }
};
