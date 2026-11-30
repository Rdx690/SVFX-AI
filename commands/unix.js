const { card, err } = require('../lib/ui');
// .unix  |  .unix 1700000000  |  .unix 2025-01-31 14:30
module.exports = {
  name: 'unix', alias: ['timestamp', 'epoch'], category: 'TOOLS',
  run: async ({ text, reply, config }) => {
    const tz = config.timezone || 'Asia/Dhaka';
    const show = (d) => d.toLocaleString('en-GB', { timeZone: tz, hour12: true });
    const q = text.trim();
    if (!q) { const n = Date.now(); return reply(card('UNIX TIME', [['Seconds', Math.floor(n / 1000)], ['Millis', n], ['Local', show(new Date(n))], ['UTC', new Date(n).toISOString()]])); }
    if (/^\d{9,13}$/.test(q)) { const ms = q.length > 11 ? Number(q) : Number(q) * 1000; return reply(card('UNIX TIME', [['Input', q], ['Local', show(new Date(ms))], ['UTC', new Date(ms).toISOString()]])); }
    const d = new Date(q.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(q) ? '' : 'Z'));
    if (isNaN(d)) return reply(err(`Use: ${config.prefix}unix 1700000000  or  ${config.prefix}unix 2025-01-31 14:30`));
    await reply(card('UNIX TIME', [['Input (UTC)', q], ['Seconds', Math.floor(d / 1000)], ['Millis', d.getTime()]]));
  }
};
