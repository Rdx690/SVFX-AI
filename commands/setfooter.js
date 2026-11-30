const { ok, err } = require('../lib/ui');
module.exports = {
  name: 'setfooter', alias: ['botfooter'], category: 'SETTINGS', self: true,
  run: async ({ text, settings, number, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}setfooter New Footer`));
    const scope = settings.setBrand(number, 'footer', text.slice(0, 200));
    await reply(ok(scope === 'global' ? 'Global footer updated' : 'Your footer updated'));
  }
};
