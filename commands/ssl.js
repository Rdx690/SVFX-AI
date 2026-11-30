const tls = require('tls');
const { card, err } = require('../lib/ui');
const web = require('../lib/web');

function certOf(host, port) {
  return new Promise((resolve, reject) => {
    const s = tls.connect({ host, port, servername: host, rejectUnauthorized: false, timeout: 8000 }, () => {
      const c = s.getPeerCertificate();
      const info = { cert: c, proto: s.getProtocol(), cipher: s.getCipher()?.name, authorized: s.authorized, authError: s.authorizationError };
      s.end(); resolve(info);
    });
    s.on('timeout', () => { s.destroy(); reject(new Error('Connection timed out')); });
    s.on('error', (e) => reject(new Error(e.code === 'ENOTFOUND' ? 'Host not found' : e.message)));
  });
}
module.exports = {
  name: 'ssl', alias: ['cert', 'sslcheck'], category: 'WEB',
  run: async ({ args, reply, config }) => {
    const raw = (args[0] || '').replace(/^https?:\/\//, '').split('/')[0];
    const [host, port] = raw.split(':');
    if (!host) return reply(err(`Use: ${config.prefix}ssl example.com`));
    await web.assertPublicHost(host).catch(e => { throw e; });
    const r = await certOf(host, Number(port) || 443).catch(e => ({ error: e.message }));
    if (r.error) return reply(err('SSL check failed: ' + r.error));
    const c = r.cert;
    if (!c || !c.valid_to) return reply(err('No certificate found'));
    const left = Math.floor((new Date(c.valid_to) - Date.now()) / 86400000);
    await reply(card('SSL CERTIFICATE', [['Host', host], ['Valid', r.authorized ? '✅ trusted' : `⚠️ ${r.authError || 'not trusted'}`], ['Subject', c.subject?.CN || '-'], ['Issuer', [c.issuer?.O, c.issuer?.CN].filter(Boolean).join(' / ') || '-'],
      ['From', String(c.valid_from)], ['Until', String(c.valid_to)], ['Days left', left < 0 ? `❌ expired ${-left} days ago` : left < 15 ? `⚠️ ${left}` : `✅ ${left}`],
      ['Protocol', `${r.proto || '-'} / ${r.cipher || '-'}`], ['Alt names', String(c.subjectaltname || '-').replace(/DNS:/g, '').slice(0, 140)]]));
  }
};
