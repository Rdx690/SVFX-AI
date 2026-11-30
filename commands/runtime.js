const { card } = require('../lib/ui');
module.exports = {
  name: 'runtime', alias: ['uptime'], category: 'MAIN',
  run: async ({ reply }) => {
    const s = process.uptime();
    const mem = process.memoryUsage().rss / 1024 / 1024;
    await reply(card('RUNTIME', [['Uptime', `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h ${Math.floor(s % 3600 / 60)}m ${Math.floor(s % 60)}s`], ['Memory', mem.toFixed(0) + ' MB'], ['Node', process.version]]));
  }
};
