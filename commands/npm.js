const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'npm', alias: ['npmjs'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const n = text.trim().split(/\s+/)[0];
    if (!n) return reply(err(`Use: ${config.prefix}npm baileys`));
    const d = await http.getJSON(`https://registry.npmjs.org/${encodeURIComponent(n).replace('%40', '@')}/latest`).catch(() => null);
    if (!d?.name) return reply(err('Package not found'));
    await reply(card('NPM PACKAGE', [['Name', d.name], ['Version', d.version], ['About', String(d.description || '-').slice(0, 160)], ['License', d.license || '-'], ['Link', `https://www.npmjs.com/package/${d.name}`]]));
  }
};
