const { card, err } = require('../lib/ui');
module.exports = {
  name: 'reverse', category: 'TOOLS',
  run: async ({ text, reply }) => {
    if (!text) return reply(err('Provide some text'));
    await reply(card('REVERSE', [['Result', [...text].reverse().join('')]]));
  }
};
