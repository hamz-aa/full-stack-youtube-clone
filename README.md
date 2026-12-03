# Kinora

Kinora is a full-stack video sharing platform ("Stories, projected.") built with the MERN stack. Users can sign up, upload videos, watch, like/dislike, comment, subscribe to channels and search.

> Work in progress: this project is being modernized. It runs locally first; deployment and real external services come later.

## Tech stack

- **Client:** React 18, Vite, React Router, axios, plain CSS with design tokens (dark and light themes), Vitest + Testing Library
- **Server:** Node.js, Express, Mongoose, JWT (access token + httpOnly refresh cookie), bcryptjs, zod, helmet
- **Database:** MongoDB (via Docker for local development)
- **Optional:** Firebase (Google sign-in and file uploads), disabled until configured

## Prerequisites

- Node.js 24 LTS (see `.nvmrc`; run `nvm use`) and npm
- Docker (for the local MongoDB)

## Setup

```bash
# 1. Install dependencies (root, client and server)
npm run install:all

# 2. Create env files
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Start MongoDB
npm run db:up

# 4. Run server (http://localhost:8080) and client (http://localhost:5173)
npm run dev
```

Set real random values for `JWT` and `JWT_REFRESH_SECRET` in `server/.env` (the server refuses to start without them; the example file shows how to generate them). Firebase values in `client/.env` can stay empty: Google sign-in and file uploads are then disabled, everything else works.

If port 27017 is already in use, start Mongo on another port with `MONGO_PORT=27018 npm run db:up` and update `MONGO` in `server/.env`.

## Scripts

Run from the repository root.

| Script                 | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run install:all`  | Clean install of root, client and server deps |
| `npm run dev`          | Start server (nodemon) and client (Vite)      |
| `npm run build`        | Production build of the client                |
| `npm test`             | Server tests (in-memory MongoDB) and client tests |
| `npm run lint`         | ESLint for client and server                  |
| `npm run format`       | Format the code with Prettier                 |
| `npm run format:check` | Check formatting without writing              |
| `npm run db:up`        | Start local MongoDB (Docker)                  |
| `npm run db:down`      | Stop local MongoDB                            |

Server only (`server/`): `npm start` (node), `npm run dev` (nodemon).

## Environment variables

### Server (`server/.env`)

The server validates these at startup and exits with a clear message if something is missing or invalid.

| Variable                                                       | Description                                                                 |
| -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `PORT`                                                         | Port the API listens on (default `8080`)                                    |
| `MONGO`                                                        | MongoDB connection string (`mongodb://localhost:27017/video-platform`)      |
| `JWT`                                                          | Secret for access tokens, min 32 chars                                      |
| `JWT_REFRESH_SECRET`                                           | Secret for refresh tokens, min 32 chars, different from `JWT`               |
| `CLIENT_URL`                                                   | Allowed browser origin(s) for CORS, comma separated                         |
| `COOKIE_SAMESITE`                                              | `lax` (default), `strict` or `none` (`none` needs `NODE_ENV=production`)    |
| `TRUST_PROXY`                                                  | Number of reverse proxies in front of the API (default `0`)                 |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Optional Firebase Admin service account. Without them `/api/auth/google` answers `503` |

### Client (`client/.env`)

| Variable                            | Description                                   |
| ----------------------------------- | --------------------------------------------- |
| `VITE_API_URL`                      | API base URL incl. `/api` (`http://localhost:8080/api`) |
| `VITE_FIREBASE_API_KEY`             | Firebase web API key (optional)               |
| `VITE_FIREBASE_AUTH_DOMAIN`         | Firebase auth domain (optional)               |
| `VITE_FIREBASE_PROJECT_ID`          | Firebase project id (optional)                |
| `VITE_FIREBASE_STORAGE_BUCKET`      | Firebase storage bucket (optional)            |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender id (optional)       |
| `VITE_FIREBASE_APP_ID`              | Firebase app id (optional)                    |

## Authentication flow

1. `POST /api/auth/signin` returns `{ user, accessToken }` and sets an httpOnly `refresh_token` cookie (7 days, `SameSite` from `COOKIE_SAMESITE`, `Secure` in production, path `/api/auth`).
2. The access token (JWT, 15 minutes) is sent as `Authorization: Bearer <token>`. It is never read from the request body or stored in `localStorage`: the client keeps it in memory.
3. When the API answers `401`, the client calls `POST /api/auth/refresh` once (the browser sends the cookie), gets a new access token and retries the request. If that fails the user is signed out.
4. `POST /api/auth/logout` clears the cookie and revokes all refresh tokens of the user.
5. `POST /api/auth/google` takes `{ idToken }` (a Firebase ID token), verifies it with firebase-admin and only then trusts the email. It returns `503` until the Firebase service account is configured.

Missing or invalid tokens always give a `401` JSON error. Errors share one shape: `{ "success": false, "status": 400, "message": "...", "errors": [...] }`.

## API overview

All routes are under `/api`, except `GET /health` (outside `/api`). Lists accept `?page=` and `?limit=` (default 20, max 50).

| Method & path                          | Auth  | Description                                       |
| -------------------------------------- | ----- | ------------------------------------------------- |
| `POST /auth/signup`                    |       | Create account (`name`, `email`, `password`)      |
| `POST /auth/signin`                    |       | Sign in with `name` + `password`                  |
| `POST /auth/refresh`                   | cookie| New access token                                  |
| `POST /auth/logout`                    |       | End the session                                   |
| `POST /auth/google`                    |       | Google sign-in with a Firebase ID token           |
| `GET /users/find/:id`                  |       | Public profile (no email)                         |
| `PUT /users/:id`, `DELETE /users/:id`  | owner | Update (`name`, `email`, `password`, `img`) / delete account |
| `PUT /users/sub/:id`, `/users/unsub/:id` | yes | Subscribe / unsubscribe (idempotent)              |
| `PUT /users/like/:videoId`, `/dislike/:videoId`, `/unreact/:videoId` | yes | Like / dislike a video, or clear your reaction (idempotent) |
| `POST /videos`                         | yes   | Upload metadata (`title`, `description`, `imgUrl`, `videoUrl`, `tags`, optional `duration` in seconds) |
| `PUT /videos/:id`, `DELETE /videos/:id`| owner | Update (returns the video) / delete               |
| `GET /videos/find/:id`                 |       | One video                                         |
| `PUT /videos/view/:id`                 |       | Count a view (1 per client and video per 10 min)  |
| `GET /videos/trend`, `/latest`, `/random` |    | Trending / newest (paged) / random feeds          |
| `GET /videos/sub`                      | yes   | Videos of subscribed channels                     |
| `GET /videos/tags?tags=a,b`            |       | Videos by tags                                    |
| `GET /videos/search?q=`                |       | Title search (case-insensitive, input escaped)    |
| `POST /comments`                       | yes   | Add a comment (`videoId`, `desc`)                 |
| `GET /comments/:videoId`               |       | Comments of a video                               |
| `DELETE /comments/:id`                 | author or video owner | Delete a comment                  |

Hardening: helmet, strict CORS (`CLIENT_URL`, credentials), rate limits (stricter on `/auth`), 10 kb JSON limit, NoSQL operator sanitizing, zod validation with field whitelisting on every route, central error handler.

## Tests

`npm test` runs the server tests (Vitest + supertest) against an in-memory MongoDB, never your Docker database. The first run downloads a MongoDB binary (a few hundred MB, cached afterwards).

## Design and frontend

The UI follows the Kinora design handoff in [`docs/design/kinora-design-handoff.md`](docs/design/kinora-design-handoff.md): cinematic dark theme by default, optional light theme (saved in `localStorage`), responsive from 320px up (bottom tab bar below 768px, icon rail up to 1099px, full sidebar above).

```
client/src/
  styles/      design tokens (CSS variables) and base styles
  components/  ui/ (Button, Chip, Avatar, Icon...), layout/ (shell), video/, watch/
  pages/       one lazy-loaded chunk per screen
  context/     auth, theme and toast providers
  hooks/       data and UI hooks (feeds, channel cache, breakpoint, debounce)
```

Uploading needs real Firebase Storage keys; without them the Upload page shows a clear "turned off" message and Google sign-in stays disabled.

## Project structure

```
client/   React app (Vite)
docs/     Design handoff
server/   Express API (config, routes, controllers, models, middleware, validators, utils, tests)
docker-compose.yml   Local MongoDB
```
