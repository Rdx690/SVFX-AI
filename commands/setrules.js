const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'setrules', category: 'GROUP', group: true, admin: true,
  run: async ({ text, from, reply, settings, number, config }) => {
    if (/^(reset|clear|off)$/i.test(text.trim())) { settings.setGroup(number, from, 'rules', ''); return reply(ok('Group rules removed')); }
    if (!text.trim()) return reply(err(`Use: ${config.prefix}setrules 1. Be kind\n2. No spam`));
    settings.setGroup(number, from, 'rules', text.trim().slice(0, 1500));
    await reply(ok(`Rules saved. Members can read them with ${config.prefix}rules`));
  }
};
