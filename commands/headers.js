const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'headers', alias: ['httpheaders', 'header'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}headers https://example.com`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0], { body: false }).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    const rows = [['Status', r.status], ['Time', r.ms + ' ms'], ['Final URL', r.url.slice(0, 100)]];
    r.chain.forEach((c, i) => rows.push([`Redirect ${i + 1}`, `${c.status} ${c.url.slice(0, 70)}`]));
    const lines = [...r.headers.entries()].slice(0, 35).map(([k, v]) => `│ ${k}: ${String(v).slice(0, 90)}`);
    await reply(card('HTTP HEADERS', rows) + '\n' + lines.join('\n'));
  }
};
