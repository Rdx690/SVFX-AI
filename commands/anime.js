const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'anime', category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}anime Naruto`));
    const r = await http.getJSON(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(text)}&limit=1`).catch(() => null);
    const a = r?.data?.[0];
    if (!a) return reply(err('Anime not found'));
    await reply(card('ANIME', [['Title', a.title], ['Type', a.type || '-'], ['Episodes', a.episodes ?? '-'], ['Status', a.status || '-'],
      ['Score', a.score ? `${a.score} / 10` : '-'], ['Aired', a.aired?.string || '-'], ['Genres', (a.genres || []).map(g => g.name).join(', ') || '-'],
      ['Synopsis', (a.synopsis || '').slice(0, 400) || '-']]), { image: a.images?.jpg?.image_url ? { url: a.images.jpg.image_url } : undefined });
  }
};
