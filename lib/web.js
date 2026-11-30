const dns = require('dns').promises;
const net = require('net');
const { UA } = require('./http');

// ---------------------------------------------------------------- SSRF guard
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80') || v.startsWith('::ffff:127.') || v.startsWith('::ffff:10.') || v.startsWith('::ffff:192.168.');
}

// Only public internet hosts are allowed (tests can set ALLOW_LOCAL=1)
async function assertPublicHost(host) {
  if (process.env.ALLOW_LOCAL === '1') return;
  const h = host.replace(/^\[|\]$/g, '');
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(h)) throw new Error('Blocked: private / local addresses are not allowed');
  const addrs = net.isIP(h) ? [{ address: h }] : await dns.lookup(h, { all: true }).catch(() => { throw new Error('Could not resolve that host'); });
  if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) throw new Error('Blocked: private / local addresses are not allowed');
}

function normalizeUrl(input) {
  let u = String(input || '').trim();
  if (!u) throw new Error('Provide a URL');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = 'https://' + u;
  const url = new URL(u);
  if (!/^https?:$/.test(url.protocol)) throw new Error('Only http / https links are allowed');
  return url;
}

// ---------------------------------------------------------------- safe fetch (manual redirects, size cap)
async function safeFetch(input, { max = 5 * 1024 * 1024, timeout = 20000, headers = {}, method = 'GET', maxRedirects = 8, body = true } = {}) {
  let url = normalizeUrl(input);
  const chain = [];
  const t0 = Date.now();
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertPublicHost(url.hostname);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeout);
    let res;
    try {
      res = await fetch(url.toString(), { method, redirect: 'manual', signal: ctl.signal, headers: { 'user-agent': UA, accept: '*/*', ...headers } });
    } catch (e) {
      clearTimeout(timer);
      throw new Error(e.name === 'AbortError' ? 'The site took too long to respond' : `Could not connect: ${e.cause?.code || e.message}`);
    }
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      clearTimeout(timer);
      try { await res.body?.cancel(); } catch {}
      chain.push({ status: res.status, url: url.toString() });
      url = new URL(loc, url);
      if (!/^https?:$/.test(url.protocol)) throw new Error('Redirected to a non-http address');
      continue;
    }
    let buffer = Buffer.alloc(0);
    try {
      if (body && method !== 'HEAD') {
        const chunks = []; let total = 0;
        for await (const c of res.body) {
          total += c.length;
          if (total > max) { ctl.abort(); const e = new Error(`The response is larger than ${(max / 1048576).toFixed(0)} MB`); e.code = 'TOO_LARGE'; throw e; }
          chunks.push(c);
        }
        buffer = Buffer.concat(chunks);
      } else { try { await res.body?.cancel(); } catch {} }
    } finally { clearTimeout(timer); }
    return { status: res.status, ok: res.ok, url: url.toString(), headers: res.headers, buffer, chain, ms: Date.now() - t0 };
  }
  throw new Error('Too many redirects');
}

const textOf = (buf) => buf.toString('utf8');
const hostFile = (u) => String(new URL(u).hostname).replace(/[^a-z0-9.-]/gi, '_');
const absUrl = (href, base) => { try { return new URL(href, base).toString(); } catch { return null; } };

// ---------------------------------------------------------------- HTML helpers (regex based, no dependencies)
function attrs(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m; const inner = tag.replace(/^<\s*[a-zA-Z0-9]+/, '').replace(/\/?>$/, '');
  while ((m = re.exec(inner))) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return out;
}
const tagsOf = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) || [];
const uniq = (a) => [...new Set(a.filter(Boolean))];

function parseHtml(html, base) {
  const get = (re) => (html.match(re) || [])[1]?.replace(/\s+/g, ' ').trim() || '';
  const metas = {};
  for (const t of tagsOf(html, 'meta')) {
    const a = attrs(t);
    const k = (a.name || a.property || a['http-equiv'] || (a.charset ? 'charset' : '')).toLowerCase();
    if (k) metas[k] = a.content ?? a.charset ?? '';
  }
  const links = tagsOf(html, 'link').map(attrs);
  const css = uniq(links.filter(l => /stylesheet/i.test(l.rel || '') && l.href).map(l => absUrl(l.href, base)));
  const icons = uniq(links.filter(l => /icon/i.test(l.rel || '') && l.href).map(l => absUrl(l.href, base)));
  const canonical = (links.find(l => /canonical/i.test(l.rel || '')) || {}).href || '';

  const scriptTags = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  const jsSrc = [], inlineJs = [];
  for (const s of scriptTags) {
    const open = s.match(/^<script\b[^>]*>/i)[0];
    const a = attrs(open);
    if (a.src) jsSrc.push(absUrl(a.src, base));
    else {
      const body = s.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
      if (body && !/application\/(ld\+)?json|text\/template|importmap|speculationrules/i.test(a.type || '')) inlineJs.push(body);
      else if (body && /ld\+json/i.test(a.type || '')) inlineJs.push('/* JSON-LD */\n' + body);
    }
  }
  const inlineCss = (html.match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) || []).map(s => s.replace(/^<style\b[^>]*>/i, '').replace(/<\/style>$/i, '').trim()).filter(Boolean);

  const imgs = [];
  for (const t of tagsOf(html, 'img')) { const a = attrs(t); for (const k of ['src', 'data-src', 'data-lazy-src']) if (a[k]) imgs.push(absUrl(a[k], base)); if (a.srcset) a.srcset.split(',').forEach(x => imgs.push(absUrl(x.trim().split(/\s+/)[0], base))); }
  for (const t of tagsOf(html, 'source')) { const a = attrs(t); if (a.srcset) a.srcset.split(',').forEach(x => imgs.push(absUrl(x.trim().split(/\s+/)[0], base))); if (a.src) imgs.push(absUrl(a.src, base)); }
  if (metas['og:image']) imgs.push(absUrl(metas['og:image'], base));
  const media = [];
  for (const n of ['video', 'audio', 'iframe', 'embed']) for (const t of tagsOf(html, n)) { const a = attrs(t); if (a.src) media.push(absUrl(a.src, base)); }

  const anchors = uniq(tagsOf(html, 'a').map(t => attrs(t).href).filter(h => h && !/^(javascript:|#|mailto:|tel:)/i.test(h)).map(h => absUrl(h, base)));
  let baseHost = ''; try { baseHost = new URL(base).hostname.replace(/^www\./, ''); } catch {}
  const internal = anchors.filter(u => { try { return new URL(u).hostname.replace(/^www\./, '') === baseHost; } catch { return false; } });
  const external = anchors.filter(u => !internal.includes(u));

  const forms = (html.match(/<form\b[\s\S]*?<\/form>/gi) || []).map(f => {
    const a = attrs(f.match(/^<form\b[^>]*>/i)[0]);
    const inputs = uniq([...f.matchAll(/<(?:input|textarea|select)\b[^>]*>/gi)].map(m => attrs(m[0]).name).filter(Boolean));
    return { action: a.action ? absUrl(a.action, base) : base, method: (a.method || 'GET').toUpperCase(), inputs };
  });
  const headings = [...html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m => m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 25);
  const comments = [...html.matchAll(/<!--([\s\S]*?)-->/g)].map(m => m[1].trim()).filter(c => c && c.length > 3 && !/^\[if|^<!\[endif/i.test(c)).slice(0, 20);
  const emails = uniq((html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).filter(e => !/\.(png|jpe?g|gif|webp|svg|css|js)$/i.test(e)));
  const phones = uniq((html.match(/(?:\+|00)\d[\d\s().-]{8,16}\d/g) || []).map(x => x.trim())).slice(0, 15);
  const socials = uniq(anchors.filter(u => /(facebook|instagram|twitter|x|tiktok|youtube|linkedin|t|wa|whatsapp|github|telegram|snapchat|pinterest)\.(com|me|link|us)\//i.test(u) || /wa\.me|t\.me/.test(u)));

  return { title: get(/<title[^>]*>([\s\S]*?)<\/title>/i), metas, canonical, css, icons, jsSrc: uniq(jsSrc), inlineJs, inlineCss, images: uniq(imgs), media: uniq(media), internal, external, forms, headings, comments, emails, phones, socials };
}

function detectTech(html, headers, extra = '') {
  const h = (k) => (headers?.get ? headers.get(k) : headers?.[k]) || '';
  const all = html + '\n' + extra;
  const found = [];
  const add = (name, cond) => { if (cond) found.push(name); };
  add('WordPress', /wp-content|wp-includes|wp-json/i.test(all));
  add('Next.js', /\/_next\/|__NEXT_DATA__/.test(all));
  add('React', /react(\.production|-dom)|data-reactroot|__REACT_DEVTOOLS|_reactRootContainer/.test(all));
  add('Vue.js', /vue(\.runtime|\.global)?(\.min)?\.js|data-v-[a-f0-9]{6}|__VUE__|\bv-(if|for|bind|model)=/.test(all));
  add('Nuxt', /\/_nuxt\/|__NUXT__/.test(all));
  add('Angular', /ng-version=|angular(\.min)?\.js|ng-app/.test(all));
  add('Svelte', /svelte-[a-z0-9]{5,}|__svelte/i.test(all));
  add('jQuery', /jquery([.-][\d.]+)?(\.min)?\.js|\bjQuery\b/.test(all));
  add('Bootstrap', /bootstrap([.-][\d.]+)?(\.min)?\.(css|js)|class="[^"]*\b(container-fluid|col-md-\d+|btn-primary)\b/.test(all));
  add('Tailwind CSS', /tailwind|class="[^"]*\b(flex|grid|px-\d|py-\d|text-(sm|lg|xl)|bg-(white|gray|black))\b/.test(all) && /tailwind|\bmd:|\blg:/.test(all));
  add('Shopify', /cdn\.shopify\.com|Shopify\.theme/.test(all));
  add('Wix', /wixstatic\.com|wix\.com/.test(all));
  add('Squarespace', /squarespace/i.test(all));
  add('Webflow', /webflow/i.test(all));
  add('Blogger', /blogger\.com|blogspot/i.test(all));
  add('Google Analytics', /google-analytics\.com|googletagmanager\.com|gtag\(/.test(all));
  add('Google Fonts', /fonts\.googleapis\.com/.test(all));
  add('Font Awesome', /font-?awesome|fa-(solid|brands|regular)/i.test(all));
  add('Cloudflare', /cloudflare/i.test(h('server')) || !!h('cf-ray'));
  add('Vercel', /vercel/i.test(h('server')) || !!h('x-vercel-id'));
  add('Netlify', /netlify/i.test(h('server')) || !!h('x-nf-request-id'));
  add('Nginx', /nginx/i.test(h('server')));
  add('Apache', /apache/i.test(h('server')));
  add('PHP', /php/i.test(h('x-powered-by')));
  add('Express', /express/i.test(h('x-powered-by')));
  add('ASP.NET', /asp\.net/i.test(h('x-powered-by')) || !!h('x-aspnet-version'));
  const gen = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || [])[1];
  if (gen) found.push(`Generator: ${gen}`);
  return uniq(found);
}

// URLs / API endpoints hiding in JavaScript
function endpointsIn(code, base) {
  const out = new Set();
  const push = (u) => { if (!u || u.length > 300) return; const a = /^https?:\/\//i.test(u) || /^wss?:\/\//i.test(u) ? u : (u.startsWith('/') ? absUrl(u, base) : null); if (a) out.add(a); };
  for (const m of code.matchAll(/["'`](https?:\/\/[^"'`\s<>\\)]{6,300}|wss?:\/\/[^"'`\s<>\\)]{6,300})["'`]/g)) push(m[1]);
  for (const m of code.matchAll(/["'`](\/(?:api|v\d|graphql|rest|ajax|auth|oauth|wp-json|_next\/data)[A-Za-z0-9_\-./?=&%{}$]*)["'`]/g)) push(m[1]);
  for (const m of code.matchAll(/(?:fetch|axios(?:\.\w+)?|\$\.(?:get|post|ajax)|\.open)\(\s*(?:["'`](?:GET|POST|PUT|DELETE|PATCH)["'`]\s*,\s*)?["'`]([^"'`]{2,250})["'`]/g)) push(m[1]);
  return [...out];
}

module.exports = { safeFetch, normalizeUrl, assertPublicHost, isPrivateIp, parseHtml, detectTech, endpointsIn, textOf, hostFile, absUrl, uniq, attrs };
