const { card, err } = require('../lib/ui');
module.exports = {
  name: 'antidelete', alias: ['ad'], category: 'PROTECTION', self: true,
  run: async ({ args, reply, settings, number, config }) => {
    const a = (args[0] || '').toLowerCase();
    if (a === 'on') settings.setUser(number, 'antidelete', true);
    else if (a === 'off') settings.setUser(number, 'antidelete', false);
    else if (a === 'chat') settings.setUser(number, 'adMode', 'chat');
    else if (a === 'inbox') settings.setUser(number, 'adMode', 'inbox');
    else if (a && a !== 'status') return reply(err(`Use: ${config.prefix}antidelete on | off | chat | inbox`));
    const u = settings.getUser(number);
    await reply(card('ANTI DELETE', [['Status', u.antidelete ? '✅ ON' : '❌ OFF'], ['Send to', u.adMode === 'inbox' ? 'Own inbox' : 'Same chat']]));
  }
};
