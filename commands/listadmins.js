const { card } = require('../lib/ui');
module.exports = {
  name: 'listadmins', alias: ['admins2', 'botadmins'], category: 'OWNER', owner: true,
  run: async ({ settings, config, reply }) => {
    const list = settings.listAdmins();
    await reply(card('BOT ADMINS', [['Main owner', config.owners.map(n => '+' + n).join(', ')], ['Bot admins', list.length], ...list.map(n => '+' + n), ['Add', `${config.prefix}addadmins 8801xxxxxxxxx`], ['Remove', `${config.prefix}deladmins 8801xxxxxxxxx`]]));
  }
};
