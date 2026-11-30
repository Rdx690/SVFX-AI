const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'country', category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}country Pakistan`));
    const r = await http.getJSON(`https://restcountries.com/v3.1/name/${encodeURIComponent(text)}?fields=name,capital,region,subregion,population,languages,currencies,flags,timezones`).catch(() => null);
    const c = Array.isArray(r) ? r[0] : null;
    if (!c) return reply(err('Country not found'));
    const langs = Object.values(c.languages || {}).join(', ');
    const curr = Object.values(c.currencies || {}).map(x => `${x.name} (${x.symbol || ''})`).join(', ');
    await reply(card('COUNTRY', [['Name', c.name?.common], ['Capital', (c.capital || []).join(', ') || '-'], ['Region', `${c.region}${c.subregion ? ' / ' + c.subregion : ''}`],
      ['Population', (c.population || 0).toLocaleString('en-US')], ['Languages', langs || '-'], ['Currency', curr || '-'], ['Timezone', (c.timezones || [])[0] || '-']]),
      { image: c.flags?.png ? { url: c.flags.png } : undefined });
  }
};
