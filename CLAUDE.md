# Project rules for Claude

## What this is
A full-stack MERN video sharing platform, being modernized for a portfolio and freelancing. The final product name is undecided: keep wording name-neutral ("the platform" / "video platform").

## Workflow
- One task per branch and per PR. Branch from `main`; every PR targets `main` (never `master`).
- Small, sensible commits. Do not run `gh pr create` unless asked: give the compare URL, PR title and PR body instead.
- Stay in scope: don't mix features, fixes and refactors in one task.

## Stack and layout
- `client/`: React 18 + Vite, Redux Toolkit, MUI, styled-components. All HTTP goes through the axios instance in `client/src/api.js` (base URL from `VITE_API_URL`). Firebase config is in `client/src/firebase.js` (`VITE_FIREBASE_*`, optional).
- `server/`: Express + Mongoose (ESM). `controllers/`, `models/`, `routes/`, entry `index.js`.
- Root: `docker-compose.yml` (MongoDB only), root `package.json` convenience scripts, Prettier config.
- npm only (no yarn/pnpm). Node version in `.nvmrc`.

## Run
```
npm run install:all
cp server/.env.example server/.env && cp client/.env.example client/.env
npm run db:up
npm run dev
```
Checks: `npm run lint`, `npm run build`, `npm run format:check`.

## Rules
- Tests only for what is required by the task; no excessive cases.
- Never commit secrets or `.env` files (only `.env.example`).
- Never touch real external services (real Firebase, hosting, cloud DBs, payments) until told to.
- Local-first plan: make everything work and be tested locally; deployment and real external services come last.
