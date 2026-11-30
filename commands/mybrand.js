const { card } = require('../lib/ui');
const realSettings = require('../lib/settings');
module.exports = {
  name: 'mybrand', alias: ['brand'], category: 'SETTINGS',
  run: async ({ settings, number, reply, config }) => {
    const b = settings.brand(number);
    const g = realSettings.get();   // the real global values
    const own = (k) => (b[k] !== g[k] ? 'yours' : 'global');
    await reply(card('BRANDING', [['Name', `${b.name}  (${own('name')})`], ['Footer', `${String(b.footer).slice(0, 60)}  (${own('footer')})`],
      ['Image', `${String(b.image).startsWith('http') ? 'link' : 'file'}  (${own('image')})`], ['Change', `${config.prefix}setname | ${config.prefix}setfooter | ${config.prefix}setimage`], ['Reset', `${config.prefix}resetbrand`]]), { image: true });
  }
};
