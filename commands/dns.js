const { card, err } = require('../lib/ui');
const http = require('../lib/http');
const TYPES = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA', 'CAA'];
// .dns example.com   |   .dns example.com MX
module.exports = {
  name: 'dns', alias: ['dnslookup', 'nslookup'], category: 'WEB',
  run: async ({ args, reply, config }) => {
    const d = (args[0] || '').toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return reply(err(`Use: ${config.prefix}dns example.com  [A|AAAA|MX|NS|TXT|CNAME]`));
    const want = args[1] ? [args[1].toUpperCase()] : ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME'];
    if (want.some(t => !TYPES.includes(t))) return reply(err('Record type must be one of: ' + TYPES.join(', ')));
    const rows = [['Domain', d]];
    const res = await Promise.all(want.map(t => http.getJSON(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=${t}`).catch(() => null)));
    res.forEach((j, i) => {
      const ans = (j?.Answer || []).filter(a => a.type !== 5 || want[i] === 'CNAME');
      if (ans.length) rows.push([want[i], ans.slice(0, 6).map(a => String(a.data).replace(/"/g, '').slice(0, 120)).join('\n│   ')]);
    });
    if (rows.length === 1) return reply(err('No DNS records found for that domain'));
    await reply(card('DNS', rows));
  }
};
