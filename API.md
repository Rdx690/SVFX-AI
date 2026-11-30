# SOURAJITVFX Pairing API

The Docker service exposes a pairing endpoint alongside Telegram pairing and the WhatsApp bot process.

## Enable the API

API key protection is optional. If `PAIRING_API_KEY` is empty or absent, the endpoint works directly with number validation and rate limiting. For production, set a strong secret on the host:

```bash
PAIRING_API_KEY=replace-with-a-long-random-secret
API_CORS_ORIGIN=https://your-website.example
API_RATE_LIMIT=10
```

If `PAIRING_API_KEY` is set, send it with `x-api-key` or Bearer authentication. If it is not set, no header is needed. `API_CORS_ORIGIN` defaults to `*`; set it to your actual website origin for production. The rate limit defaults to 10 requests per API key/IP per minute.

## Generate a pairing code

```bash
curl -G 'https://YOUR-DOMAIN.example/api/code' \
  -H 'x-api-key: YOUR_PAIRING_API_KEY' \
  --data-urlencode 'number=913xxxxxxxxx'
```

Direct mode (when `PAIRING_API_KEY` is not set):

```bash
curl -G 'https://YOUR-DOMAIN.example/api/code' \
  --data-urlencode 'number=913xxxxxxxxx'
```

Bearer authentication is also supported:

```bash
curl -H 'Authorization: Bearer YOUR_PAIRING_API_KEY' \
  'https://YOUR-DOMAIN.example/api/code?number=913xxxxxxxxx'
```

Success response:

```json
{
  "ok": true,
  "service": "SOURAJITVFX",
  "number": "913xxxxxxxxx",
  "code": "ABCD-EFGH",
  "reused": false,
  "expiresIn": 150
}
```

The API reuses an active code for the same number instead of invalidating it. Pairing codes expire in about 2.5 minutes. A `409` means the number is already paired, `401` means the API key is invalid, and `429` means the rate limit was reached.

## Browser example

Do not expose the API key in a public browser bundle. Call this endpoint from your website backend/serverless function:

```js
const response = await fetch(`${process.env.SOURAJITVFX_API}/api/code?number=${encodeURIComponent(number)}`, {
  headers: { 'x-api-key': process.env.SOURAJITVFX_API_KEY }
});
const result = await response.json();
```

## Telegram remains enabled

Set `TELEGRAM_BOT_TOKEN` separately to keep Telegram `/pair` working. The API and Telegram use the same existing pairing manager, so both can operate at the same time without creating duplicate active codes.

## 24/7 hosting

Use the included Dockerfile on Koyeb, Railway, or Render. These platforms keep the Node process and API listener running; `/healthz` is available for health checks. WhatsApp session files are runtime data, so use a persistent volume/disk when the platform supports it, or pair again after an ephemeral redeploy.
