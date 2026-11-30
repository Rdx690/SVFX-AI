const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'numberfact', alias: ['numfact'], category: 'INTERNET',
  run: async ({ text, reply }) => {
    const n = text.trim() || 'random';
    if (n !== 'random' && !/^\d+$/.test(n)) return reply(err('Use: .numberfact 42  (or .numberfact random)'));
    const t = await require('../lib/http').getText(`http://numbersapi.com/${n}`).catch(() => '');
    if (!t) return reply(err('Could not fetch a number fact right now'));
    await reply(card('NUMBER FACT', [t]));
  }
};
