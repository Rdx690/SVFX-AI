const { card } = require('../lib/ui');
module.exports = {
  name: 'pairs', alias: ['users'], category: 'OWNER', owner: true,
  run: async ({ reply, getPairedNumbers, sessions }) => {
    const nums = getPairedNumbers();
    await reply(card('PAIRED USERS', [['Total', nums.length], ...nums.map((n, i) => `${i + 1}. +${n} ${sessions.has(n) ? '🟢' : '🔴'}`)]));
  }
};
