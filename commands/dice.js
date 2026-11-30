const { card } = require('../lib/ui');
module.exports = { name: 'dice', alias: ['roll'], category: 'FUN', run: async ({ reply }) => reply(card('DICE', [['Rolled', '🎲 ' + (1 + Math.floor(Math.random() * 6))]])) };
