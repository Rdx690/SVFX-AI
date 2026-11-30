const { ok } = require('../lib/ui');
module.exports = {
  name: 'resetbrand', alias: ['resetname'], category: 'SETTINGS', self: true,
  run: async ({ settings, number, reply }) => {
    const scope = settings.resetBrand(number);
    await reply(ok(scope === 'global' ? 'Global branding reset to defaults' : 'Your branding reset. The global name, footer and image are used again'));
  }
};
