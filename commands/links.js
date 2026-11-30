const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'links', alias: ['getlinks'], category: 'WEB',
  run: async ({ sock, msg, from, text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}links https://example.com`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0]).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    const p = web.parseHtml(web.textOf(r.buffer), r.url);
    const body = [`LINKS OF ${r.url}`, '', `INTERNAL (${p.internal.length})`, ...p.internal, '', `EXTERNAL (${p.external.length})`, ...p.external, '', `SOCIAL (${p.socials.length})`, ...p.socials].join('\n');
    const rows = [['Page', web.hostFile(r.url)], ['Internal', p.internal.length], ['External', p.external.length], ['Social', p.socials.length]];
    if (p.internal.length + p.external.length > 40) await sock.sendMessage(from, { document: Buffer.from(body), mimetype: 'text/plain', fileName: `${web.hostFile(r.url)}_links.txt`, caption: card('LINKS', rows) }, { quoted: msg });
    else await reply(card('LINKS', [...rows, ...p.internal.slice(0, 20).map(x => '↳ ' + x), ...p.external.slice(0, 20).map(x => '↗ ' + x)]));
  }
};
