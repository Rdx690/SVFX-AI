const { card, err } = require('../lib/ui');
// .greeting on | off | set Hello {name}!   -> automatic first reply to people who message you for the first time
module.exports = {
  name: 'greeting', alias: ['greet', 'setgreeting'], category: 'PERSONAL', self: true,
  run: async ({ args, text, settings, number, reply, config }) => {
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'on' || sub === 'off') settings.setUser(number, 'greetingOn', sub === 'on');
    else if (sub === 'set') {
      const t = text.replace(/^set\s+/i, '').trim();
      if (!t) return reply(err(`Use: ${config.prefix}greeting set Hello {name}! I will reply soon.`));
      settings.setUser(number, 'greetingText', t.slice(0, 500));
    } else if (sub && sub !== 'status') return reply(err(`Use: ${config.prefix}greeting on | off | set <text>   ({name} = their name)`));
    const u = settings.getUser(number);
    await reply(card('GREETING', [['Status', u.greetingOn ? '✅ ON' : '❌ OFF'], ['Text', String(u.greetingText).slice(0, 120)], ['Works in', 'private chats, first message only']]));
  }
};
