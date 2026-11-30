const { card, err } = require('./ui');

// Builds simple on/off (or emoji) switch commands stored per paired session
module.exports = ({ name, alias = [], category, key, title, emoji = false, defaultEmoji = '❤️' }) => ({
  name, alias, category, self: true,
  run: async ({ args, reply, settings, number, config, applyAutomation }) => {
    const a = (args[0] || '').toLowerCase();
    if (emoji) {
      if (a === 'off') settings.setUser(number, key, '');
      else if (a === 'on') settings.setUser(number, key, defaultEmoji);
      else if (a && a !== 'status') settings.setUser(number, key, args[0]);
    } else {
      if (a === 'on') settings.setUser(number, key, true);
      else if (a === 'off') settings.setUser(number, key, false);
      else if (a && a !== 'status') return reply(err(`Use: ${config.prefix}${name} on | off`));
    }
    if (applyAutomation) applyAutomation();
    const v = settings.getUser(number)[key];
    await reply(card(title, [['Status', v ? (emoji ? `✅ ON  ${v}` : '✅ ON') : '❌ OFF']]));
  }
});
