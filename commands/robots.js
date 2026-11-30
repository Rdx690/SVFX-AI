const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'robots', alias: ['sitemap'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}robots example.com`));
    const base = web.normalizeUrl(text.trim().split(/\s+/)[0]);
    const origin = base.origin;
    const rb = await web.safeFetch(origin + '/robots.txt', { max: 300 * 1024 }).catch(e => ({ error: e.message }));
    if (rb.error) return reply(err(rb.error));
    const txt = rb.ok ? web.textOf(rb.buffer) : '';
    const maps = web.uniq([...txt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]));
    let sm = null;
    for (const u of maps.length ? maps.slice(0, 1) : [origin + '/sitemap.xml']) {
      const r = await web.safeFetch(u, { max: 3 * 1024 * 1024 }).catch(() => null);
      if (r && r.ok) { const xml = web.textOf(r.buffer); sm = { url: u, count: (xml.match(/<loc>/gi) || []).length, sample: [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].slice(0, 5).map(m => m[1]) }; }
    }
    const rows = [['Site', base.hostname], ['robots.txt', rb.ok ? `✅ ${txt.length} chars` : `❌ HTTP ${rb.status}`], ['Sitemaps', maps.length ? maps.join(', ').slice(0, 150) : 'none declared']];
    if (sm) rows.push(['sitemap', `${sm.count} URLs (${sm.url.slice(0, 60)})`], ...sm.sample.map(x => '↳ ' + x));
    await reply(card('ROBOTS', rows) + (txt ? '\n' + txt.slice(0, 1200) : ''));
  }
};
