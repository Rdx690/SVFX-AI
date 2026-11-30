const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'ip', alias: ['iplookup'], category: 'INTERNET',
  run: async ({ text, reply, config }) => {
    const q = text.trim().split(/\s+/)[0];
    if (!q) return reply(err(`Use: ${config.prefix}ip 8.8.8.8`));
    const d = await http.getJSON(`http://ip-api.com/json/${encodeURIComponent(q)}?fields=status,message,country,regionName,city,zip,lat,lon,timezone,isp,org,query`).catch(() => null);
    if (!d || d.status !== 'success') return reply(err(d?.message ? `Lookup failed: ${d.message}` : 'Lookup failed'));
    await reply(card('IP LOOKUP', [['IP', d.query], ['Country', d.country], ['Region', d.regionName], ['City', d.city], ['ISP', d.isp], ['Timezone', d.timezone], ['Location', `${d.lat}, ${d.lon}`]]));
  }
};
