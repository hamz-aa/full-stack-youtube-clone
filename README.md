# Video Platform

A full-stack video sharing platform built with the MERN stack. Users can sign up, upload videos, watch, like/dislike, comment, subscribe to channels and search.

> Work in progress: this project is being modernized. It runs locally first; deployment and real external services come later.

## Tech stack

- **Client:** React 18, Vite, Redux Toolkit (+ redux-persist), React Router, MUI, styled-components, axios
- **Server:** Node.js, Express, Mongoose, JWT (httpOnly cookie), bcryptjs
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

Set a real random value for `JWT` in `server/.env`. Firebase values in `client/.env` can stay empty: Google sign-in and file uploads are then disabled, everything else works.

If port 27017 is already in use, start Mongo on another port with `MONGO_PORT=27018 npm run db:up` and update `MONGO` in `server/.env`.

## Scripts

Run from the repository root.

| Script                 | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run install:all`  | Clean install of root, client and server deps |
| `npm run dev`          | Start server (nodemon) and client (Vite)      |
| `npm run build`        | Production build of the client                |
| `npm run lint`         | ESLint for client and server                  |
| `npm run format`       | Format the code with Prettier                 |
| `npm run format:check` | Check formatting without writing              |
| `npm run db:up`        | Start local MongoDB (Docker)                  |
| `npm run db:down`      | Stop local MongoDB                            |

Server only (`server/`): `npm start` (node), `npm run dev` (nodemon).

## Environment variables

### Server (`server/.env`)

| Variable     | Description                                | Example                                    |
| ------------ | ------------------------------------------ | ------------------------------------------ |
| `PORT`       | Port the API listens on (default `8080`)   | `8080`                                     |
| `MONGO`      | MongoDB connection string                  | `mongodb://localhost:27017/video-platform` |
| `JWT`        | Secret used to sign auth tokens            | a long random string                       |
| `CLIENT_URL` | Allowed browser origin for CORS            | `http://localhost:5173`                    |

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

## Project structure

```
client/   React app (Vite)
server/   Express API (controllers, models, routes)
docker-compose.yml   Local MongoDB
```
