const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'cat', category: 'INTERNET',
  run: async ({ reply }) => {
    const d = await http.getJSON('https://api.thecatapi.com/v1/images/search').catch(() => null);
    const u = d?.[0]?.url;
    if (!u) return reply(err('Could not fetch a cat right now'));
    await reply(card('CAT', ['🐱 Meow!']), { image: { url: u } });
  }
};
