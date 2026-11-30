const { card } = require('../lib/ui');
const up = (s) => `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h ${Math.floor(s % 3600 / 60)}m ${Math.floor(s % 60)}s`;
module.exports = {
  name: 'alive', alias: ['online', 'bot'], category: 'MAIN',
  run: async ({ reply, settings, sessions }) => {
    await reply(card('ALIVE', [['Status', 'Online ✅'], ['Bot', settings.get().name], ['Uptime', up(process.uptime())], ['Sessions', sessions.size]]), { image: true });
  }
};
