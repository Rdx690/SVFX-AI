const { card, err, ok } = require('../lib/ui');
// .setwelcome <text>   placeholders: {user} {group} {count} {desc}      .setwelcome reset
module.exports = {
  name: 'setwelcome', category: 'GROUP', group: true, admin: true,
  run: async ({ text, from, reply, settings, number, config }) => {
    const key = 'welcomeText';
    if (/^(reset|off|default)$/i.test(text.trim())) { settings.setGroup(number, from, key, ''); return reply(ok('Welcome message reset to the default')); }
    if (!text.trim()) {
      const cur = settings.getGroup(number, from)[key];
      return reply(card('WELCOME MESSAGE', [['Current', cur || '(default)'], ['Set', config.prefix + 'setwelcome Hello {user}, welcome to {group}!'], ['Placeholders', '{user} {group} {count} {desc}'], ['Switch on/off', config.prefix + 'welcome on']]));
    }
    settings.setGroup(number, from, key, text.trim().slice(0, 800));
    await reply(card('WELCOME MESSAGE', [['Saved', text.trim().slice(0, 150)], ['Note', 'Make sure ' + config.prefix + 'welcome is ON']]));
  }
};
