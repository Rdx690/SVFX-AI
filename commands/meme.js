const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'meme', category: 'INTERNET',
  run: async ({ reply }) => {
    for (let i = 0; i < 4; i++) {
      const d = await http.getJSON('https://meme-api.com/gimme').catch(() => null);
      if (d?.url && !d.nsfw && !d.spoiler) return reply(card('MEME', [['Title', String(d.title).slice(0, 120)], ['Subreddit', 'r/' + d.subreddit]]), { image: { url: d.url } });
    }
    await reply(err('Could not fetch a meme right now'));
  }
};
