const http = require('http');
const crypto = require('crypto');
const { normalizePhone } = require('./lib/utils');

const port = Number(process.env.PORT) || 8080;
const startedAt = Date.now();
const apiKey = String(process.env.PAIRING_API_KEY || '').trim();
const corsOrigin = String(process.env.API_CORS_ORIGIN || '*').trim() || '*';
const limit = Math.max(1, Number(process.env.API_RATE_LIMIT) || 10);
const windowMs = 60 * 1000;
const attempts = new Map();

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': corsOrigin,
    'access-control-allow-headers': 'content-type, x-api-key, authorization',
    'access-control-allow-methods': 'GET, OPTIONS'
  });
  res.end(JSON.stringify(body));
}

function authorized(req) {
  if (!apiKey) return true;
  const provided = String(req.headers['x-api-key'] || '').trim() ||
    String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(apiKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function rateLimited(req) {
  const id = String(req.headers['x-api-key'] || req.socket.remoteAddress || 'unknown');
  const now = Date.now();
  const recent = (attempts.get(id) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  attempts.set(id, recent);
  if (attempts.size > 2000) {
    for (const [key, values] of attempts) if (!values.some((t) => now - t < windowMs)) attempts.delete(key);
  }
  return recent.length > limit;
}

async function pairingCode(number) {
  // Lazy load avoids a circular startup dependency: main.js requires this server.
  const main = require('./main');
  if (!main || typeof main.startSession !== 'function') throw new Error('pairing service is not ready');
  return main.startSession(number, false, { internal: false });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/healthz' || url.pathname === '/') {
    return send(res, 200, { ok: true, service: 'SOURAJITVFX', uptime: Math.floor((Date.now() - startedAt) / 1000) });
  }

  if (url.pathname === '/api/code' && req.method === 'GET') {
    if (!authorized(req)) return send(res, 401, { ok: false, error: 'unauthorized' });
    if (rateLimited(req)) return send(res, 429, { ok: false, error: 'rate_limited', retryAfterSeconds: 60 });

    const raw = url.searchParams.get('number') || '';
    const number = normalizePhone(raw);
    if (!/^\d{10,15}$/.test(number)) {
      return send(res, 400, { ok: false, error: 'invalid_number', message: 'Use a 10-15 digit number with country code' });
    }

    try {
      const result = await pairingCode(number);
      if (result?.status === 'code') {
        return send(res, 200, { ok: true, service: 'SOURAJITVFX', number, code: result.code, reused: !!result.reused, expiresIn: result.expiresIn });
      }
      if (result?.status === 'paired') return send(res, 409, { ok: false, error: 'already_paired', number });
      return send(res, 502, { ok: false, error: 'pairing_failed', message: result?.error || 'Could not generate a pairing code' });
    } catch (err) {
      console.error(`  ! API pairing error: ${String(err?.message || err).slice(0, 120)}`);
      return send(res, 502, { ok: false, error: 'pairing_failed', message: 'Could not generate a pairing code' });
    }
  }

  return send(res, 404, { ok: false, error: 'not_found' });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`  ✔ Health/API server listening on 0.0.0.0:${port}`);
  console.log(apiKey ? '  ✔ Pairing API enabled with API-key protection' : '  ⚠ Pairing API enabled without API key (rate limit only)');
});

server.on('error', (err) => console.error(`  ! Health/API server error: ${err.message}`));
