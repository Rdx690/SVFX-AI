const { card, err } = require('../lib/ui');
const MODES = ['off', 'delete', 'warn', 'kick'];
// .antispam on|warn | delete | kick | off      (6 messages in 8 seconds)
module.exports = {
  name: 'antispam', category: 'PROTECTION', group: true, admin: true, botAdmin: true,
  run: async ({ args, from, reply, settings, number, config }) => {
    let a = (args[0] || '').toLowerCase();
    if (a === 'on') a = 'warn';
    if (a) {
      if (!MODES.includes(a)) return reply(err('Use: ' + config.prefix + 'antispam warn | delete | kick | off'));
      settings.setGroup(number, from, 'antispam', a);
    }
    const m = settings.getGroup(number, from).antispam;
    await reply(card('ANTI SPAM', [['Mode', m === 'off' ? '❌ OFF' : '✅ ' + ({ delete: 'Delete only', warn: 'Delete + warn', kick: 'Delete + remove' })[m]], ['Trigger', '6 messages in 8 seconds'], ['Admins', 'are never punished']]));
  }
};
