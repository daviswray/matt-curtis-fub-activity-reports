# Call Reporting (Follow Up Boss)

Heroku-oriented monorepo: **Vite + React** frontend, **Express + TypeScript** API, **Postgres** via Drizzle migrations. All FUB credentials stay on the server.

## Prerequisites

- Node 20+
- Docker (optional, for local Postgres)

## Local Postgres

```bash
docker compose up -d
cp .env.example .env
# Edit .env — DATABASE_URL matches docker-compose.yml by default
npm install
```

Run migrations (development shortcut — does not require compiling the server first):

```bash
npm run db:migrate:dev
```

Production-style migrate (after building the server):

```bash
npm run build --workspace=server
npm run db:migrate --workspace=server
```

## Development

```bash
npm run dev
```

- Frontend: http://localhost:5173 (proxies `/api` and `/webhooks` to the API)
- API: http://localhost:3001  
- Health: `GET /api/health`  
- FUB connectivity smoke test (requires env): `GET /api/fub/ping`

## FUB environment variables

Set on the server only (see [.env.example](.env.example)):

| Variable           | Purpose                                      |
| ------------------ | -------------------------------------------- |
| `FUB_API_KEY`      | Basic-auth username (API key)                |
| `FUB_SYSTEM_NAME`  | `X-System`                                   |
| `FUB_SYSTEM_KEY`   | `X-System-Key` + webhook `FUB-Signature` HMAC |
| `FUB_ACCOUNT_SLUG` | URL slug for `/webhooks/fub/:slug` (default: `default`) |

## Sync CLI

Backfill resources in dependency order:

```bash
npm run sync:dev -- all
```

Single resource:

```bash
npm run sync:dev -- users
```

Resources: `users`, `teams`, `customFields`, `dealCustomFields`, `people`, `calls`, `textMessages`, `appointments`, `deals`, `events`.

Production / Heroku (requires compiled `dist/`):

```bash
npm run build --workspace=server
npm run sync --workspace=server -- all
```

## Webhooks

1. The first request to `/webhooks/fub/:slug` ensures `fub_accounts.slug` exists (`ensureDefaultAccount`). Match `:slug` to `FUB_ACCOUNT_SLUG` (default `default`).
2. Register webhook URLs in FUB pointing at:

   `https://<your-host>/webhooks/fub/<FUB_ACCOUNT_SLUG>`

3. Ingest queues rows into `fub_webhook_events`. Process asynchronously:

```bash
npm run webhook:process:dev
# or after build:
npm run webhook:process --workspace=server
```

The HTTP handler verifies `FUB-Signature`, responds quickly with `200`, and persists the payload for the worker.

## Heroku

1. Create app + **Heroku Postgres**.
2. Set config vars: `DATABASE_URL` (from addon), `FUB_*`, `NODE_ENV=production`.
3. Deploy from this repo root (has `Procfile` + `heroku-postbuild`).
4. **Release phase** runs migrations; **web** dyno serves API + static `client/dist`.

Optional **worker** dyno later: `npm run webhook:process --workspace=server` on a schedule or queue.

## Project layout

| Path        | Role                                                |
| ----------- | --------------------------------------------------- |
| `client/`   | Vite React UI                                       |
| `server/`   | Express API, FUB client, sync, webhooks, Drizzle    |
| `server/drizzle/` | SQL migrations + Drizzle journal              |

## References

- [Follow Up Boss API](https://docs.followupboss.com/reference/getting-started)
- Internal patterns: Grant Team `FUB_API_AGENT_GUIDE.md` (Basic auth + system headers; embedded signing is optional for this app)
