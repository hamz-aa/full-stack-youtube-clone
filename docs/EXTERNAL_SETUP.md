# External setup checklist

Everything in Kinora runs locally with Docker. These are the steps that still need an outside account or key. Do them in order; nothing here is needed for local development.

Generate each secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 1. MongoDB Atlas (database)

1. Create an Atlas account and a free cluster.
2. Create a database user and allow the backend host's IP (or `0.0.0.0/0` for a first test).
3. Copy the connection string, add a database name (for example `/kinora`), and set it on the **backend host** as:
   - `MONGO=mongodb+srv://<user>:<password>@<cluster>/kinora?retryWrites=true&w=majority`
4. Optional: seed demo data once from your machine with that value: `MONGO=<atlas string> SEED_ALLOW_PRODUCTION=1 npm run seed --prefix server`.

## 2. Backend hosting (Render, Railway, Fly.io or similar)

Deploy `server/` (it has a `Dockerfile`; or build command `npm ci --omit=dev`, start command `node index.js`). Health check path: `/health`. Set these environment variables on the host:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Usually injected by the host (default `8080`) |
| `MONGO` | From step 1 |
| `JWT` | Random secret, 32+ chars |
| `JWT_REFRESH_SECRET` | A different random secret, 32+ chars |
| `CLIENT_URL` | The frontend origin, for example `https://kinora.example.com` (comma separate several; no trailing path) |
| `TRUST_PROXY` | `1` behind one proxy (most hosts) |
| `COOKIE_SAMESITE` | `none` if the frontend and API are on different sites (for example `*.vercel.app` and `*.onrender.com`); `lax` if they share a registrable domain |
| `COOKIE_SECURE` | `true` (the default in production; required with `none`) |
| `COOKIE_DOMAIN` | Only when sharing the cookie across subdomains, for example `.example.com` |
| `LOG_LEVEL` | Optional, default `info` |

Then check `https://<api-host>/health` and `https://<api-host>/api/docs`.

## 3. Frontend hosting (Vercel, Netlify, Cloudflare Pages or similar)

1. Deploy `client/`: build command `npm run build`, output directory `dist`.
2. Set `VITE_API_URL=https://<api-host>/api` (these values are baked in at build time, so rebuild after changing them).
3. Add a **SPA redirect** so deep links work: every path rewrites to `/index.html` (Netlify: `/* /index.html 200` in `public/_redirects`; Vercel: a rewrite of `/(.*)` to `/index.html`; Cloudflare Pages: same `_redirects` rule).
4. Put the resulting frontend URL into `CLIENT_URL` on the backend (step 2) and redeploy the backend.
5. Prefer serving both from one domain through a proxy? Use the provided client Docker image (nginx proxies `/api`; set `API_UPSTREAM` to the API URL and build with `VITE_API_URL=/api`).

## 4. Object storage for uploads (required in production)

Uploads work locally with no account: the API stores files on disk (`STORAGE_DRIVER=local`, folder `UPLOAD_DIR`, a Docker named volume in `docker-compose.yml`). **In production you need an object storage provider (Cloudinary, S3 or Firebase Storage), because host disks are usually ephemeral and uploaded videos would vanish on every deploy or restart.** The API talks to storage through a small driver interface (`server/storage/index.js`); a provider is added by writing one file that implements it and selecting it with `STORAGE_DRIVER`. The environment variables each driver will read:

| Driver | `STORAGE_DRIVER` | Variables |
| --- | --- | --- |
| Local disk (built in) | `local` | `UPLOAD_DIR`, `PUBLIC_URL` |
| Cloudinary | `cloudinary` | `CLOUDINARY_URL` (or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) |
| Amazon S3 (or S3-compatible) | `s3` | `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, optional `S3_ENDPOINT`, `S3_PUBLIC_URL` (CDN base) |
| Firebase Storage | `firebase` | `FIREBASE_STORAGE_BUCKET` plus the `FIREBASE_*` service account values from step 5 |

Until a cloud driver exists, a production deployment must mount a persistent disk or volume at `UPLOAD_DIR` and set `PUBLIC_URL` to the public origin of the API (the one that serves `/api/files`). Uploads that never get published are removed after `UPLOAD_TTL_HOURS` (default 24) by a job that runs at start and every `CLEANUP_INTERVAL_MIN` (default 60); a cloud driver needs to implement `list()` for this to work. Size limits: `MAX_VIDEO_MB` (default 200) and `MAX_IMAGE_MB` (default 5). If a proxy sits in front, raise its request body limit above `MAX_VIDEO_MB` (the bundled nginx config already does).

## 5. Firebase (Google sign-in), optional

1. Create a Firebase project. Enable **Authentication, Google** provider; add your frontend domain under Authorized domains.
2. Add a **web app** and copy its config into the frontend build environment:
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
3. Create a **service account** key (Project settings, Service accounts, Generate new private key) and set on the backend host:
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (keep the key on one line with literal `\n` for line breaks). Never commit this file or value.
4. Redeploy both; the Google button turns on by itself. (Uploads do not use the browser Firebase SDK; to store files in Firebase Storage later, add the `firebase` driver from step 4.)

## 6. Real demo content

The seed uses public sample clips. For a portfolio, upload a handful of real videos with real thumbnails through the app (works locally; production needs step 4), or edit the `VIDEOS` and `MEDIA` lists in `server/scripts/seed.js` to point at your own hosted files. Remove or rotate the public demo accounts (`demo` and friends, password in the README) on any public deployment.

## 7. Live link in the README and portfolio

Replace `_not deployed yet_` in the README "Live demo" line with the frontend URL, add the same link to the GitHub repository description and "Website" field, and to your portfolio.

## 8. Custom domain, optional

1. Buy or pick a domain; add it in the frontend host (and a subdomain such as `api.` in the backend host if you want one).
2. Create the DNS records the hosts ask for; wait for HTTPS certificates.
3. Update `CLIENT_URL` (backend), `VITE_API_URL` (frontend, rebuild) and Firebase Authorized domains. If both share the registrable domain you can switch `COOKIE_SAMESITE` back to `lax` and set `COOKIE_DOMAIN`.
