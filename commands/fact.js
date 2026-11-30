const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'fact', alias: ['funfact'], category: 'INTERNET',
  run: async ({ reply }) => {
    const d = await http.getJSON('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en').catch(() => null);
    if (!d?.text) return reply(err('Could not fetch a fact right now'));
    await reply(card('FUN FACT', [d.text]));
  }
};
