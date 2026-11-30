const { card } = require('../lib/ui');
const activity = require('../lib/activity');
const { findMember } = require('../lib/group');
module.exports = {
  name: 'top', alias: ['active', 'leaderboard'], category: 'GROUP', group: true,
  run: async ({ from, reply, number, meta }) => {
    const top = activity.top(number, from, 10);
    if (!top.length) return reply(card('TOP MEMBERS', ['No messages counted yet. Counting starts when the bot sees messages.']));
    const medals = ['🥇', '🥈', '🥉'];
    const jids = top.map(([u]) => (findMember(meta, u) || {}).id).filter(Boolean);
    await reply(card('TOP MEMBERS', [['Messages counted', activity.total(number, from)], ...top.map(([u, n], i) => `${medals[i] || `${i + 1}.`} @${u} — ${n}`)]), { mentions: jids });
  }
};
