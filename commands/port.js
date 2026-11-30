const net = require('net');
const { card, err } = require('../lib/ui');
const web = require('../lib/web');
const check = (host, port) => new Promise((resolve) => {
  const t0 = Date.now();
  const s = net.connect({ host, port, timeout: 5000 });
  s.on('connect', () => { s.destroy(); resolve({ open: true, ms: Date.now() - t0 }); });
  s.on('timeout', () => { s.destroy(); resolve({ open: false, why: 'timeout' }); });
  s.on('error', (e) => resolve({ open: false, why: e.code === 'ECONNREFUSED' ? 'closed' : e.code || 'error' }));
});
// .port example.com 80 443 22
module.exports = {
  name: 'port', alias: ['portcheck', 'portscan'], category: 'WEB',
  run: async ({ args, reply, config }) => {
    const host = (args[0] || '').replace(/^https?:\/\//, '').split('/')[0];
    const ports = [...new Set(args.slice(1).map(Number).filter(p => p > 0 && p < 65536))].slice(0, 10);
    if (!host || !ports.length) return reply(err(`Use: ${config.prefix}port example.com 80 443 22  (max 10 ports)`));
    await web.assertPublicHost(host);
    const rows = [['Host', host]];
    for (const p of ports) { const r = await check(host, p); rows.push([`Port ${p}`, r.open ? `🟢 open (${r.ms} ms)` : `🔴 ${r.why}`]); }
    await reply(card('PORT CHECK', rows));
  }
};
