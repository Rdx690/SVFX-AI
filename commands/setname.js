const { ok, err } = require('../lib/ui');
// .setname My Bot  -> changes the bot name for YOUR paired number only (the owner changes the global name)
module.exports = {
  name: 'setname', alias: ['botname'], category: 'SETTINGS', self: true,
  run: async ({ text, settings, number, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}setname New Name`));
    const scope = settings.setBrand(number, 'name', text.slice(0, 60));
    await reply(ok(scope === 'global' ? `Global bot name set: ${text}` : `Your bot name set: ${text}`));
  }
};
