const { card, err } = require('../lib/ui');
const remind = require('../lib/remind');
// .remind 10m take medicine   |   .remind 1h30m call mom
module.exports = {
  name: 'remind', alias: ['reminder', 'timer'], category: 'TOOLS',
  run: async ({ sock, from, number, args, reply, config }) => {
    const ms = remind.parseDuration(args[0] || '');
    const text = args.slice(1).join(' ');
    if (!ms || !text) return reply(err(`Use: ${config.prefix}remind 10m take medicine\nUnits: s, m, h, d (example 1h30m)`));
    if (ms < 5000 || ms > 7 * 86400000) return reply(err('Time must be between 5 seconds and 7 days'));
    const r = remind.add(sock, number, from, ms, text.slice(0, 500));
    await reply(card('REMINDER SET', [['In', args[0]], ['Text', text.slice(0, 100)], ['ID', r.id], ['At', new Date(r.at).toLocaleString('en-GB', { timeZone: config.timezone || 'Asia/Dhaka', hour12: true })]]));
  }
};
