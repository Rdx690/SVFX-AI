const { card, err } = require('../lib/ui');
const web = require('../lib/web');

const EXT = { 'text/html': 'html', 'application/xhtml+xml': 'html', 'application/json': 'json', 'text/css': 'css', 'application/javascript': 'js', 'text/javascript': 'js', 'application/xml': 'xml', 'text/xml': 'xml', 'text/plain': 'txt' };

// .fetch <url> -> the full page source as a file
module.exports = {
  name: 'fetch', alias: ['source', 'src', 'getsource'], category: 'WEB',
  run: async ({ sock, msg, from, text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}fetch https://example.com`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0], { max: 8 * 1024 * 1024 }).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    const ct = (r.headers.get('content-type') || 'text/html').split(';')[0].trim().toLowerCase();
    const ext = EXT[ct] || (/html|xml/.test(ct) ? 'html' : /json/.test(ct) ? 'json' : /javascript/.test(ct) ? 'js' : ct.startsWith('text/') ? 'txt' : 'bin');
    const src = web.textOf(r.buffer);
    const title = ext === 'html' ? ((src.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim() : '';
    const rows = [['Status', `${r.status}${r.ok ? ' ✅' : ' ⚠️'}`], ['Type', ct], ['Size', (r.buffer.length / 1024).toFixed(1) + ' KB'], ['Time', r.ms + ' ms']];
    if (r.chain.length) rows.splice(1, 0, ['Final URL', r.url.slice(0, 100)]);
    if (title) rows.push(['Title', title.slice(0, 100)]);
    await sock.sendMessage(from, { document: r.buffer, mimetype: ct === 'text/html' ? 'text/html' : ct, fileName: `${web.hostFile(r.url)}.${ext}`, caption: card('FETCH', rows) }, { quoted: msg });
  }
};
