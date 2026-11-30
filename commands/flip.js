const { card } = require('../lib/ui');
module.exports = { name: 'flip', alias: ['coin'], category: 'FUN', run: async ({ reply }) => reply(card('COIN FLIP', [['Result', Math.random() < 0.5 ? '🪙 Heads' : '🪙 Tails']])) };
