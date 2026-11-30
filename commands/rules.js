const { card, err } = require('../lib/ui');
module.exports = {
  name: 'rules', alias: ['grouprules'], category: 'GROUP', group: true,
  run: async ({ from, reply, settings, number, meta, config }) => {
    const r = settings.getGroup(number, from).rules;
    if (!r) return reply(err(`No rules set yet. Admins can add them with ${config.prefix}setrules`));
    await reply(card('GROUP RULES', [['Group', meta.subject], r]));
  }
};
