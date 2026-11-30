const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'wiki', alias: ['wikipedia'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}wiki Albert Einstein`));
    const s = await http.getJSON(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(text)}&limit=1&format=json`).catch(() => null);
    const title = s?.[1]?.[0];
    if (!title) return reply(err('No Wikipedia article found'));
    const d = await http.getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`).catch(() => null);
    if (!d?.extract) return reply(err('Could not load that article'));
    await reply(card('WIKIPEDIA', [['Title', d.title], d.extract.slice(0, 700), ['Read more', d.content_urls?.desktop?.page || '-']]), { image: d.thumbnail?.source ? { url: d.thumbnail.source } : undefined });
  }
};
