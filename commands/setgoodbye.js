const { card, err, ok } = require('../lib/ui');
// .setgoodbye <text>   placeholders: {user} {group} {count} {desc}      .setgoodbye reset
module.exports = {
  name: 'setgoodbye', category: 'GROUP', group: true, admin: true,
  run: async ({ text, from, reply, settings, number, config }) => {
    const key = 'goodbyeText';
    if (/^(reset|off|default)$/i.test(text.trim())) { settings.setGroup(number, from, key, ''); return reply(ok('Goodbye message reset to the default')); }
    if (!text.trim()) {
      const cur = settings.getGroup(number, from)[key];
      return reply(card('GOODBYE MESSAGE', [['Current', cur || '(default)'], ['Set', config.prefix + 'setgoodbye Hello {user}, welcome to {group}!'], ['Placeholders', '{user} {group} {count} {desc}'], ['Switch on/off', config.prefix + 'welcome on']]));
    }
    settings.setGroup(number, from, key, text.trim().slice(0, 800));
    await reply(card('GOODBYE MESSAGE', [['Saved', text.trim().slice(0, 150)], ['Note', 'Make sure ' + config.prefix + 'welcome is ON']]));
  }
};
