const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

function fail(e, what) {
  if (e && e.name === 'AbortError') return new Error(`${what} timed out`);
  return new Error(`${what} failed: ${e?.cause?.code || e?.message || e}`);
}

// Small fetch wrapper with timeout
async function request(url, { timeout = 60000, headers = {}, method = 'GET' } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    return await fetch(url, { method, signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': UA, ...headers } });
  } catch (e) { throw fail(e, 'Request'); }
  finally { clearTimeout(t); }
}

async function getText(url, opts) {
  const res = await request(url, opts);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return text;
}

async function getJSON(url, opts) {
  const text = await getText(url, { headers: { accept: 'application/json,text/plain,*/*' }, ...opts });
  try { return JSON.parse(text); } catch { throw new Error('Service returned an invalid response'); }
}

// Download to a Buffer with a hard size cap
async function getBuffer(url, { max = 90 * 1024 * 1024, timeout = 120000, headers = {} } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': UA, ...headers } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const len = Number(res.headers.get('content-length') || 0);
    const tooLarge = (size) => { ctl.abort(); const e = new Error('TOO_LARGE'); e.code = 'TOO_LARGE'; e.size = size; return e; };
    if (len && len > max) throw tooLarge(len);
    const chunks = []; let total = 0;
    for await (const c of res.body) {
      total += c.length;
      if (total > max) throw tooLarge(total);
      chunks.push(c);
    }
    return { buffer: Buffer.concat(chunks), type: res.headers.get('content-type') || '' };
  } catch (e) {
    if (e.code === 'TOO_LARGE') throw e;
    throw fail(e, 'Download');
  } finally { clearTimeout(t); }
}

module.exports = { request, getText, getJSON, getBuffer, UA };
