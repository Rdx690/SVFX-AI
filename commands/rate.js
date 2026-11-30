const crypto = require('crypto');
const { card, err } = require('../lib/ui');
module.exports = {
  name: 'rate', category: 'FUN',
  run: async ({ text, reply }) => {
    if (!text) return reply(err('Tell me what to rate. Example: .rate my new phone'));
    const n = crypto.createHash('md5').update(text.toLowerCase()).digest()[0] % 101;
    await reply(card('RATE', [['Item', text], ['Score', `${n}/100`]]));
  }
};
