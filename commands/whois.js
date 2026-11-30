const { card, err } = require('../lib/ui');
const http = require('../lib/http');
module.exports = {
  name: 'whois', alias: ['domain', 'domaininfo'], category: 'WEB',
  run: async ({ args, reply, config }) => {
    const d = (args[0] || '').toLowerCase().replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return reply(err(`Use: ${config.prefix}whois example.com`));
    const j = await http.getJSON(`https://rdap.org/domain/${encodeURIComponent(d)}`, { timeout: 25000 }).catch(e => ({ error: e.message }));
    if (j.error) return reply(err(/404/.test(j.error) ? 'Domain not found (it may be unregistered)' : 'WHOIS lookup failed: ' + j.error));
    const ev = (a) => (j.events || []).find(e => e.eventAction === a)?.eventDate;
    const day = (x) => (x ? String(x).slice(0, 10) : '-');
    const reg = (j.entities || []).find(e => (e.roles || []).includes('registrar'));
    const regName = reg?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || reg?.handle || '-';
    await reply(card('WHOIS', [['Domain', j.ldhName || d], ['Registrar', regName], ['Created', day(ev('registration'))], ['Expires', day(ev('expiration'))], ['Updated', day(ev('last changed'))],
      ['Status', (j.status || []).slice(0, 4).join(', ') || '-'], ['Nameservers', (j.nameservers || []).map(n => n.ldhName).slice(0, 4).join(', ') || '-']]));
  }
};
