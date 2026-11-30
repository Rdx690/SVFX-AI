const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'dog', category: 'INTERNET',
  run: async ({ reply }) => {
    const d = await http.getJSON('https://dog.ceo/api/breeds/image/random').catch(() => null);
    if (!d?.message) return reply(err('Could not fetch a dog right now'));
    await reply(card('DOG', ['🐶 Woof!']), { image: { url: d.message } });
  }
};
