const { card, err } = require('../lib/ui');
module.exports = {
  name: 'welcome', alias: ['goodbye'], category: 'PROTECTION', group: true, admin: true,
  run: async ({ args, reply, settings, number, from, config }) => {
    const a = (args[0] || '').toLowerCase();
    if (a === 'on') settings.setGroup(number, from, 'welcome', true);
    else if (a === 'off') settings.setGroup(number, from, 'welcome', false);
    else if (a && a !== 'status') return reply(err(`Use: ${config.prefix}welcome on | off`));
    await reply(card('WELCOME', [['Status', settings.getGroup(number, from).welcome ? '✅ ON' : '❌ OFF']]));
  }
};
