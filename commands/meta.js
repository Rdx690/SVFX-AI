const { card, err } = require('../lib/ui');
const web = require('../lib/web');
module.exports = {
  name: 'meta', alias: ['metadata', 'og'], category: 'WEB',
  run: async ({ text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}meta https://example.com`));
    const r = await web.safeFetch(text.trim().split(/\s+/)[0]).catch(e => ({ error: e.message }));
    if (r.error) return reply(err(r.error));
    const p = web.parseHtml(web.textOf(r.buffer), r.url);
    const m = p.metas;
    const rows = [['Title', p.title || '-']];
    const add = (label, v) => { if (v) rows.push([label, String(v).slice(0, 160)]); };
    add('Description', m.description); add('Keywords', m.keywords); add('Canonical', p.canonical); add('Robots', m.robots);
    add('OG title', m['og:title']); add('OG type', m['og:type']); add('OG site', m['og:site_name']); add('OG image', m['og:image']);
    add('Twitter card', m['twitter:card']); add('Theme color', m['theme-color']); add('Generator', m.generator); add('Viewport', m.viewport); add('Charset', m.charset);
    add('Icon', p.icons[0]);
    const img = m['og:image'] ? web.absUrl(m['og:image'], r.url) : null;
    await reply(card('PAGE META', rows), { image: img ? { url: img } : undefined });
  }
};
