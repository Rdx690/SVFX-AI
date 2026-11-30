const { card, err } = require('../lib/ui');
module.exports = {
  name: 'antilink', category: 'PROTECTION', group: true, admin: true, botAdmin: true,
  run: async ({ args, reply, settings, number, from, config }) => {
    const a = (args[0] || '').toLowerCase();
    if (a === 'on' || a === 'delete') settings.setGroup(number, from, 'antilink', 'delete');
    else if (a === 'kick') settings.setGroup(number, from, 'antilink', 'kick');
    else if (a === 'off') settings.setGroup(number, from, 'antilink', 'off');
    else if (a && a !== 'status') return reply(err(`Use: ${config.prefix}antilink on | kick | off`));
    const m = settings.getGroup(number, from).antilink;
    await reply(card('ANTI LINK', [['Mode', m === 'off' ? '❌ OFF' : m === 'kick' ? '✅ Delete + Kick' : '✅ Delete']]));
  }
};
