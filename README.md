# Kinora

[![CI](https://github.com/hamz-aa/full-stack-youtube-clone/actions/workflows/ci.yml/badge.svg)](https://github.com/hamz-aa/full-stack-youtube-clone/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Stories, projected.** Kinora is a full-stack video sharing platform built with the MERN stack: sign up, upload, watch, like, comment, subscribe and search, in a cinematic dark theme (with a light one).

![Kinora home, dark theme](docs/screenshots/home-dark.jpg)

> Live demo: _not deployed yet_. See [docs/EXTERNAL_SETUP.md](docs/EXTERNAL_SETUP.md) for the steps that need outside accounts.

## Features

- Accounts with username and password (bcrypt), short-lived access token plus httpOnly refresh cookie, optional Google sign-in
- Home with a featured video, category chips and "load more"; Trending; Subscriptions feed; search
- Video player with seek, mute and fullscreen; view counting; related videos
- Like and dislike, subscribe and unsubscribe, share
- Comments with likes, one level of replies, edit (author) and delete (author or video owner), optimistic updates and correct counts
- Uploads that work locally with no external service: drag and drop, progress bar, automatic first-frame thumbnail or your own image, detected duration; files are validated by content, stored through a swappable storage driver and served with HTTP range requests (seekable)
- Save to Library and a watch History grouped by day (remove one, clear all)
- Channel pages (avatar, subscribers, join date, Videos by newest or most viewed, About) linked from every channel name and avatar
- Manage your videos: edit title, description, tags and thumbnail; delete with confirmation and stored-file cleanup
- Account settings: display name, about, avatar upload, change password (needs the current one)
- Dark and light themes, responsive from 320px (bottom tab bar, icon rail, full sidebar), keyboard and screen reader friendly
- REST API documented with OpenAPI at `/api/docs`

## Screenshots

| Home (light) | Watch |
| --- | --- |
| ![Home, light theme](docs/screenshots/home-light.jpg) | ![Watch page](docs/screenshots/watch-dark.jpg) |

| Trending | Subscriptions | Mobile (390px) |
| --- | --- | --- |
| ![Trending](docs/screenshots/trending-dark.jpg) | ![Subscriptions](docs/screenshots/subscriptions-dark.jpg) | ![Home on mobile](docs/screenshots/home-mobile.jpg) |

| Upload | Library | History |
| --- | --- | --- |
| ![Upload](docs/screenshots/upload-light.jpg) | ![Library](docs/screenshots/library-light.jpg) | ![History](docs/screenshots/history-light.jpg) |

| Channel | Manage videos | Settings |
| --- | --- | --- |
| ![Channel](docs/screenshots/channel-light.jpg) | ![Manage videos](docs/screenshots/manage-light.jpg) | ![Settings](docs/screenshots/settings-light.jpg) |

## Tech stack

- **Client:** React 19, Vite 8, React Router 7, axios, plain CSS with design tokens, Vitest and Testing Library
- **Server:** Node.js 24, Express 5, Mongoose 9, zod, JWT, bcryptjs, helmet, pino, compression
- **Database:** MongoDB 7
- **Delivery:** Docker (nginx for the SPA), GitHub Actions CI
- **Storage:** local disk driver behind a small interface (Cloudinary, S3 or Firebase Storage can plug in; see [docs/EXTERNAL_SETUP.md](docs/EXTERNAL_SETUP.md))
- **Optional:** Firebase (Google sign-in)

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React SPA"] -->|"static files"| Nginx["nginx<br/>(client container)"]
  Browser -->|"/api (same origin)"| Nginx
  Nginx -->|"proxy /api"| API["Express API<br/>(server container)"]
  API --> Mongo[("MongoDB")]
  API --> Files[("Uploads<br/>volume / object storage")]
  Browser -.->|"optional: Google sign-in"| Firebase["Firebase<br/>Auth"]
  API -.->|"verify ID tokens"| Firebase
```

In Docker the browser talks to one origin: nginx serves the SPA and proxies `/api` to the server, so cookies are first-party and there is no CORS. In a split deployment (static host plus separate API host) the client calls the API directly and the cookie settings below apply.

## Quickstart

### With Docker (everything in one command)

```bash
cp server/.env.example server/.env   # then set JWT and JWT_REFRESH_SECRET (see the file)
docker compose up --build            # or: npm run docker:up
npm run docker:seed                  # optional: load the demo data
```

Open <http://localhost:3000> (change the port with `WEB_PORT`). The API reference is at <http://localhost:3000/api/docs>. Stop with `docker compose down` (add `-v` to delete the database volume).

### Without Docker for the app (MongoDB in Docker)

```bash
npm run install:all
cp server/.env.example server/.env && cp client/.env.example client/.env
# set JWT and JWT_REFRESH_SECRET in server/.env
npm run db:up        # MongoDB only (docker-compose.dev.yml)
npm run seed         # optional: demo data
npm run dev          # API on :8080, client on :5173
```

Needs Node 24 (see `.nvmrc`). If port 27017 is taken: `MONGO_PORT=27018 npm run db:up` and update `MONGO`.

### Demo data and credentials

`npm run seed` is idempotent: it adds 6 demo users, 24 videos (sample media and thumbnails that load from public hosts), tags, view counts, dates, comments with replies and likes, subscriptions, and saved videos and watch history for `demo`, and never duplicates on a second run. `npm run seed:reset` **wipes users, videos, comments, saves and history** in the database named by `MONGO`, then seeds again.

| Username | Email | Password |
| --- | --- | --- |
| `demo` | `demo@kinora.test` | `Kinora123!` |
| `aria.vale`, `northlight`, `studio_marlow`, `kenji`, `juniper` | `<name>@kinora.test` | `Kinora123!` |

These are public development credentials. The seed refuses to run with `NODE_ENV=production` unless `SEED_ALLOW_PRODUCTION=1`.

## Scripts

Run from the repository root.

| Script | What it does |
| --- | --- |
| `npm run install:all` | Clean install of root, client and server dependencies |
| `npm run dev` | Server (`node --watch`) and client (Vite) |
| `npm run build` | Production build of the client |
| `npm test` | Server tests (in-memory MongoDB) and client tests |
| `npm run lint` / `npm run format:check` | ESLint (flat config) / Prettier check |
| `npm run format` | Format with Prettier |
| `npm run seed` / `npm run seed:reset` | Add demo data / wipe and reseed |
| `npm run db:up` / `npm run db:down` | MongoDB only, for local development |
| `npm run docker:up` | Full stack in Docker |
| `npm run docker:seed` | Seed the Docker database |
| `npm run size --prefix client` | Bundle size report and budget (run after `npm run build`) |

## Environment variables

### Server (`server/.env`)

Validated at startup; the server exits with a clear message if something is wrong.

| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development`, `production` or `test` (default `development`) |
| `PORT` | API port (default `8080`) |
| `MONGO` | MongoDB connection string |
| `JWT` | Access-token secret, min 32 chars |
| `JWT_REFRESH_SECRET` | Refresh-token secret, min 32 chars, different from `JWT` |
| `CLIENT_URL` | Allowed browser origin(s) for CORS, comma separated |
| `COOKIE_SAMESITE` | `lax` (default), `strict` or `none` (cross-site deployments) |
| `COOKIE_SECURE` | `true`/`false`; defaults to `true` in production. Must be on with `none` |
| `COOKIE_DOMAIN` | Optional cookie domain, e.g. `.example.com` |
| `TRUST_PROXY` | Number of reverse proxies in front of the API (default `0`) |
| `LOG_LEVEL` | `fatal` to `trace` or `silent` (default `info`) |
| `STORAGE_DRIVER` | File storage driver; `local` (default) writes to `UPLOAD_DIR` |
| `UPLOAD_DIR` | Folder for local uploads (default `uploads`, git-ignored; a named volume in Docker) |
| `PUBLIC_URL` | Public origin of the API, used in uploaded-file URLs (default `http://localhost:PORT`) |
| `MAX_VIDEO_MB`, `MAX_IMAGE_MB` | Upload size limits (default 200 and 5) |
| `UPLOAD_TTL_HOURS`, `CLEANUP_INTERVAL_MIN` | Unpublished uploads older than the TTL are deleted (default 24 h, checked every 60 min) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Optional Firebase Admin credentials; without them `/api/auth/google` answers `503` |

### Client (`client/.env`, baked in at build time)

Validated in `client/src/config.js`; an invalid build shows a clear error screen.

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | API base URL including `/api` (or just `/api` behind a proxy) |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Optional Firebase web config (Google sign-in only) |

### Docker Compose (root `.env`, all optional)

`WEB_PORT` (default `3000`), `MONGO_DB` (default `kinora`), `VITE_FIREBASE_*` (passed to the client build).

## Testing

`npm test` runs the server suite (Vitest and supertest on an in-memory MongoDB, never your real database; the first run downloads a MongoDB binary) and the client suite (Vitest and Testing Library). CI runs lint, format check, both suites and the client build on every push and pull request.

## API reference

Interactive OpenAPI docs are served by the API at **`/api/docs`** (raw spec at `/api/openapi.json`, source in `server/docs/openapi.js`). Highlights:

- Sign in with `POST /api/auth/signin`; send the access token as `Authorization: Bearer <token>`. The refresh cookie is scoped to `/api/auth`.
- Lists accept `?page=` and `?limit=` (default 20, max 50).
- Errors share one shape: `{ "success": false, "status": 400, "message": "...", "errors": [...] }`. 5xx errors include a `requestId` that matches the `X-Request-Id` header and the server logs.
- `GET /health` reports API and database status.

## Project structure

```
client/                  React app (Vite)
  src/config.js            validated build-time environment
  src/pages/               one lazy-loaded chunk per screen
  src/components/          ui/, layout/, video/, watch/, error boundary
  src/context/, hooks/     auth, theme, toasts; data hooks
  Dockerfile, nginx.conf.template
server/                  Express API
  app.js, index.js         app factory; entry with graceful shutdown
  config/                  validated environment
  routes/, controllers/, models/, validators/, middleware/, utils/
  docs/openapi.js          OpenAPI spec
  scripts/seed.js          demo data
  tests/
docs/                    design handoff, screenshots, EXTERNAL_SETUP.md
docker-compose.yml       full stack (mongo, server, client)
docker-compose.dev.yml   MongoDB only
.github/workflows/ci.yml
```

## Security notes

- Passwords are hashed with bcrypt; usernames are unique case-insensitively; sign in gives one generic error for every failure.
- Access tokens (15 min) live only in memory in the browser. The 7-day refresh token is an httpOnly, SameSite cookie limited to `/api/auth`, and logout revokes every refresh token of the user.
- helmet, strict CORS with credentials, global and stricter auth rate limits, a 10 kb body limit, in-place stripping of Mongo operator keys, and zod validation with field whitelisting on every route.
- Server errors never leak details; they return a `requestId` instead. Logs redact the `Authorization` and cookie headers.
- Secrets live only in untracked `.env` files; the server refuses to start without strong, distinct JWT secrets. Dependencies are audited with `npm audit` (0 high or critical).
- Known limit: video search is a case-insensitive substring match on titles, fine for a demo-sized catalogue; a larger one would want a text or search index.

## License

[MIT](LICENSE)
