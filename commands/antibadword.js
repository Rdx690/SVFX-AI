const { card, err } = require('../lib/ui');
const MODES = ['off', 'delete', 'warn', 'kick'];
// .antibadword on|warn | delete | kick | off      (a word from .badword list)
module.exports = {
  name: 'antibadword', category: 'PROTECTION', group: true, admin: true, botAdmin: true,
  run: async ({ args, from, reply, settings, number, config }) => {
    let a = (args[0] || '').toLowerCase();
    if (a === 'on') a = 'warn';
    if (a) {
      if (!MODES.includes(a)) return reply(err('Use: ' + config.prefix + 'antibadword warn | delete | kick | off'));
      settings.setGroup(number, from, 'antibadword', a);
    }
    const m = settings.getGroup(number, from).antibadword;
    await reply(card('ANTI BAD WORD', [['Mode', m === 'off' ? '❌ OFF' : '✅ ' + ({ delete: 'Delete only', warn: 'Delete + warn', kick: 'Delete + remove' })[m]], ['Trigger', 'a word from .badword list'], ['Admins', 'are never punished']]));
  }
};
