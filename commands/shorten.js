const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'shorten', alias: ['short', 'tinyurl'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const u = text.trim().split(/\s+/)[0];
    if (!/^https?:\/\//i.test(u)) return reply(err(`Use: ${config.prefix}shorten https://example.com/long/link`));
    const out = (await http.getText(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(u)}`).catch(() => '')).trim();
    if (!/^https?:\/\//i.test(out)) return reply(err(out.replace(/^Error:\s*/i, '') || 'Could not shorten that link'));
    await reply(card('SHORT LINK', [['Short', out], ['Original', u.slice(0, 80)]]));
  }
};
