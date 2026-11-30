const { ok } = require('../lib/ui');
module.exports = {
  name: 'reload', category: 'OWNER', owner: true,
  run: async ({ reply, reloadCommands }) => reply(ok(`${reloadCommands()} commands reloaded`))
};
