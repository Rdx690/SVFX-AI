# SOURAJITVFX Docker deployment

The repository includes one shared `Dockerfile` for Koyeb, Railway, and Render. The container listens on `PORT` (default `8080`) and exposes `GET /healthz` for platform health checks.

## Required environment variables

- `TELEGRAM_BOT_TOKEN` — optional; only needed for Telegram `/pair` support.
- `PAIRING_API_KEY` — optional; when set, `GET /api/code?number=...` requires this secret. If absent, direct mode works with rate limiting only.
- `API_CORS_ORIGIN` — optional website origin, default `*`.
- `API_RATE_LIMIT` — optional requests per API key/IP per minute, default `10`.
- `PORT` — optional; the platform normally provides this automatically. The image defaults to `8080`.

Do not commit WhatsApp sessions, Telegram tokens, or `.env` files. Persistent session storage depends on the platform: if the service is recreated without a persistent disk, pair the WhatsApp number again.

## Koyeb

1. Create a new **Web Service** from the GitHub repository.
2. Select **Dockerfile** as the build method; the root `Dockerfile` is detected automatically.
3. Add `TELEGRAM_BOT_TOKEN` under environment variables if Telegram pairing is required.
4. Set the exposed/service port to `8080` or use the platform-provided `PORT`.
5. Set the health check path to `/healthz` and deploy.

## Railway

1. Create a new project from the repository.
2. Railway detects `Dockerfile` and `railway.json` automatically.
3. Add `TELEGRAM_BOT_TOKEN` as a Railway variable when needed.
4. Deploy and use the generated service domain for the health check.

## Render

1. Create a **Web Service** from the repository.
2. Choose **Docker** as the runtime. `render.yaml` can also be used as a Blueprint.
3. Add `TELEGRAM_BOT_TOKEN` in the Environment tab when needed.
4. Render uses `/healthz` and the container's `PORT` automatically.

## Local Docker test

```bash
docker build -t sourajitvfx .
docker run --rm -p 8080:8080 -e TELEGRAM_BOT_TOKEN= sourajitvfx
curl http://localhost:8080/healthz
```

A successful response contains `"ok":true` and `"service":"SOURAJITVFX"`.
