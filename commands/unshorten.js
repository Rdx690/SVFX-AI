const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'unshorten', alias: ['expand', 'redirects'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}unshorten https://bit.ly/xxxx`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0], { body: false, maxRedirects: 12 }).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    await reply(card('UNSHORTEN', [['Hops', r.chain.length], ...r.chain.map((c, i) => [`${i + 1}. ${c.status}`, c.url.slice(0, 90)]), ['Final', r.url], ['Status', r.status]]));
  }
};
