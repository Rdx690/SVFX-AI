const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'fox', category: 'INTERNET',
  run: async ({ reply }) => {
    const d = await http.getJSON('https://randomfox.ca/floof/').catch(() => null);
    if (!d?.image) return reply(err('Could not fetch a fox right now'));
    await reply(card('FOX', ['🦊']), { image: { url: d.image } });
  }
};
