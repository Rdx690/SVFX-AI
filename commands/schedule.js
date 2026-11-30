const { card, err } = require('../lib/ui');
const remind = require('../lib/remind');
// .schedule 30m Meeting starts now!   -> the bot posts this text in the group later (kept across restarts)
module.exports = {
  name: 'schedule', alias: ['post', 'later'], category: 'GROUP', group: true, admin: true,
  run: async ({ sock, from, number, args, reply, config }) => {
    const ms = remind.parseDuration(args[0] || '');
    const text = args.slice(1).join(' ');
    if (!ms || !text) return reply(err(`Use: ${config.prefix}schedule 30m Your message\nUnits: s, m, h, d (example 1h30m)`));
    if (ms < 5000 || ms > 7 * 86400000) return reply(err('Time must be between 5 seconds and 7 days'));
    const r = remind.add(sock, number, from, ms, text.slice(0, 1500), { plain: true });
    await reply(card('POST SCHEDULED', [['In', args[0]], ['Text', text.slice(0, 80)], ['ID', r.id], ['Cancel', `${config.prefix}delremind ${r.id}`]]));
  }
};
