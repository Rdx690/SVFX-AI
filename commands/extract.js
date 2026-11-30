const { card, err } = require('../lib/ui');
const web = require('../lib/web');
const { createZip } = require('../lib/zip');

const MB = 1024 * 1024;
const safeName = (url, i, ext) => {
  let base = 'file';
  try { base = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || 'index'); } catch {}
  base = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.(css|js|map)$/i, '').slice(0, 50) || 'file';
  return `${String(i + 1).padStart(2, '0')}_${base}.${ext}`;
};

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

// .extract <url> -> ZIP with html + every CSS / JS file + source maps + a deep inspection report
module.exports = {
  name: 'extract', alias: ['deepfetch', 'sitedump', 'inspectsite'], category: 'WEB',
  run: async ({ sock, msg, from, text, reply, config }) => {
    if (!text) return reply(err(`Use: ${config.prefix}extract https://example.com`));
    try { await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }); } catch {}

    const page = await web.safeFetch(text.trim().split(/\s+/)[0], { max: 6 * MB }).catch(e => ({ error: e.message }));
    if (page.error) return reply(err(page.error));
    const html = web.textOf(page.buffer);
    const base = page.url;
    const p = web.parseHtml(html, base);

    // ---- download CSS + JS (budget: 40 files, 3 MB each, 25 MB total) ----
    let total = 0;
    const grab = async (item) => {
      try {
        if (total > 25 * MB) throw new Error('size budget reached');
        const r = await web.safeFetch(item.url, { max: 3 * MB, timeout: 15000 });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        total += r.buffer.length;
        return { ...item, ok: true, buffer: r.buffer, text: r.buffer.toString('utf8') };
      } catch (e) { return { ...item, ok: false, error: e.message }; }
    };
    const first = [...p.css.map(url => ({ url, kind: 'css' })), ...p.jsSrc.map(url => ({ url, kind: 'js' }))].slice(0, 40);
    let files = await pool(first, 6, grab);

    // ---- second pass: CSS @import and JS source maps ----
    const have = new Set(files.map(f => f.url));
    const more = [];
    for (const f of files.filter(f => f.ok)) {
      if (f.kind === 'css') for (const m of f.text.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/g)) { const u = web.absUrl(m[1], f.url); if (u && !have.has(u) && more.length < 10) { have.add(u); more.push({ url: u, kind: 'css' }); } }
      if (f.kind === 'js') { const m = f.text.match(/\/\/[#@]\s*sourceMappingURL=([^\s'"]+)/); if (m && !m[1].startsWith('data:')) { const u = web.absUrl(m[1], f.url); if (u && !have.has(u) && more.length < 20) { have.add(u); more.push({ url: u, kind: 'map' }); } } }
    }
    files = files.concat(await pool(more, 6, grab));

    // ---- analysis ----
    const jsAll = [...files.filter(f => f.ok && f.kind === 'js').map(f => ({ src: f.url, code: f.text })), ...p.inlineJs.map((c, i) => ({ src: `inline script ${i + 1}`, code: c }))];
    const endpoints = web.uniq(jsAll.flatMap(j => web.endpointsIn(j.code, base))).slice(0, 150);
    const cssAssets = web.uniq(files.filter(f => f.ok && f.kind === 'css').flatMap(f => [...f.text.matchAll(/url\(\s*["']?(?!data:)([^"')]+)["']?\s*\)/g)].map(m => web.absUrl(m[1].trim(), f.url)))).slice(0, 150);
    const tech = web.detectTech(html, page.headers, jsAll.map(j => j.code.slice(0, 200000)).join('\n'));
    const okFiles = files.filter(f => f.ok);
    const hdr = (k) => page.headers.get(k) || '-';

    const L = (arr, n = 100) => (arr.length ? arr.slice(0, n).map(x => '  ' + x).join('\n') + (arr.length > n ? `\n  ... and ${arr.length - n} more` : '') : '  (none)');
    const report = [
      'SITE EXTRACT REPORT', '='.repeat(60),
      `URL:           ${text.trim()}`, `Final URL:     ${page.url}`, `Status:        ${page.status}`, `Load time:     ${page.ms} ms`,
      `Server:        ${hdr('server')}`, `Content-Type:  ${hdr('content-type')}`, `HTML size:     ${(page.buffer.length / 1024).toFixed(1)} KB`,
      `Technologies:  ${tech.join(', ') || 'not detected'}`, '',
      '== PAGE ==', `Title: ${p.title || '-'}`, `Canonical: ${p.canonical || '-'}`, '',
      '== META TAGS ==', ...Object.entries(p.metas).map(([k, v]) => `  ${k}: ${String(v).slice(0, 200)}`), '',
      '== HEADINGS ==', L(p.headings.map(h => '- ' + h)), '',
      `== STYLESHEETS (${p.css.length} linked, ${p.inlineCss.length} inline) ==`, L(files.filter(f => f.kind === 'css').map(f => `${f.ok ? '✔' : '✖'} ${f.url}${f.ok ? ` (${(f.buffer.length / 1024).toFixed(1)} KB)` : ` — ${f.error}`}`)), '',
      `== SCRIPTS (${p.jsSrc.length} linked, ${p.inlineJs.length} inline) ==`, L(files.filter(f => f.kind === 'js').map(f => `${f.ok ? '✔' : '✖'} ${f.url}${f.ok ? ` (${(f.buffer.length / 1024).toFixed(1)} KB)` : ` — ${f.error}`}`)), '',
      '== SOURCE MAPS ==', L(files.filter(f => f.kind === 'map').map(f => `${f.ok ? '✔' : '✖'} ${f.url}${f.ok ? '' : ` — ${f.error}`}`)), '',
      '== API ENDPOINTS / URLS FOUND IN JAVASCRIPT ==', L(endpoints, 150), '',
      '== ASSETS REFERENCED BY CSS (fonts / images) ==', L(cssAssets, 100), '',
      `== FORMS (${p.forms.length}) ==`, L(p.forms.map(f => `${f.method} ${f.action}  fields: ${f.inputs.join(', ') || '-'}`)), '',
      `== IMAGES (${p.images.length}) ==`, L(p.images, 100), '',
      `== MEDIA / IFRAMES (${p.media.length}) ==`, L(p.media, 50), '',
      `== INTERNAL LINKS (${p.internal.length}) ==`, L(p.internal, 100), '',
      `== EXTERNAL LINKS (${p.external.length}) ==`, L(p.external, 100), '',
      '== CONTACT / SOCIAL ==', `Emails: ${p.emails.join(', ') || '-'}`, `Phones: ${p.phones.join(', ') || '-'}`, 'Social:', L(p.socials, 30), '',
      '== HTML COMMENTS ==', L(p.comments.map(c => c.replace(/\s+/g, ' ').slice(0, 160)), 20), '',
      '== RESPONSE HEADERS ==', ...[...page.headers.entries()].map(([k, v]) => `  ${k}: ${String(v).slice(0, 200)}`)
    ].join('\n');

    const entries = [{ name: 'index.html', data: page.buffer }];
    okFiles.forEach((f, i) => entries.push({ name: `${f.kind === 'map' ? 'maps' : f.kind}/${safeName(f.url, i, f.kind === 'map' ? 'map' : f.kind)}`, data: f.buffer }));
    p.inlineJs.forEach((c, i) => entries.push({ name: `inline/script_${i + 1}.js`, data: c }));
    p.inlineCss.forEach((c, i) => entries.push({ name: `inline/style_${i + 1}.css`, data: c }));
    entries.push({ name: 'report.txt', data: report });
    entries.push({ name: 'urls.txt', data: web.uniq([page.url, ...p.css, ...p.jsSrc, ...p.images, ...p.media, ...p.internal, ...p.external, ...endpoints, ...cssAssets]).join('\n') });
    const zip = createZip(entries);

    const rows = [['Site', web.hostFile(page.url)], ['Status', page.status], ['Title', (p.title || '-').slice(0, 70)], ['Tech', tech.slice(0, 6).join(', ') || '-'],
      ['CSS', `${okFiles.filter(f => f.kind === 'css').length}/${p.css.length} files + ${p.inlineCss.length} inline`], ['JS', `${okFiles.filter(f => f.kind === 'js').length}/${p.jsSrc.length} files + ${p.inlineJs.length} inline`],
      ['Source maps', okFiles.filter(f => f.kind === 'map').length], ['API URLs', endpoints.length], ['Images', p.images.length], ['Links', `${p.internal.length} internal, ${p.external.length} external`], ['Forms', p.forms.length], ['ZIP size', (zip.length / 1024).toFixed(0) + ' KB']];
    await sock.sendMessage(from, { document: zip, mimetype: 'application/zip', fileName: `${web.hostFile(page.url)}_source.zip`, caption: card('EXTRACT', rows) }, { quoted: msg });
    try { await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }); } catch {}
  }
};
