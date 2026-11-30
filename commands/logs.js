const { card, err } = require('../lib/ui');
// .logs [n]   -> last console lines (useful when the host gives no shell access)
module.exports = {
  name: 'logs', alias: ['console2'], category: 'OWNER', owner: true,
  run: async ({ args, reply }) => {
    const buf = global.__botLogs || [];
    if (!buf.length) return reply(err('No log lines captured yet'));
    const n = Math.min(60, Math.max(5, parseInt(args[0], 10) || 25));
    await reply(card('LOGS', [`Last ${Math.min(n, buf.length)} of ${buf.length} lines`]) + '\n```\n' + buf.slice(-n).join('\n').slice(-3500) + '\n```');
  }
};
