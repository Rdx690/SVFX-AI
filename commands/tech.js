const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'tech', alias: ['whatweb', 'stack', 'builtwith'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}tech https://example.com`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0]).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    const html = web.textOf(r.buffer);
    const p = web.parseHtml(html, r.url);
    let js = '';
    for (const u of p.jsSrc.slice(0, 6)) { const j = await web.safeFetch(u, { max: 2 * 1024 * 1024, timeout: 10000 }).catch(() => null); if (j?.ok) js += j.buffer.toString('utf8').slice(0, 300000) + '\n'; }
    const t = web.detectTech(html, r.headers, js);
    await reply(card('TECH STACK', [['Site', web.hostFile(r.url)], ['Server', r.headers.get('server') || '-'], ['Powered by', r.headers.get('x-powered-by') || '-'], ['Detected', t.join(', ') || 'nothing recognised'], ['Scripts', p.jsSrc.length], ['Stylesheets', p.css.length]]));
  }
};
