# Todo App

A simple, fast todo app built with **Next.js 14** (App Router) and **React 18**. Todos are stored in the browser's `localStorage`, so there's no backend or database to configure.

## Features

- ✅ Add, complete, and delete todos
- 🔍 Filter by **all / active / completed**
- 🧹 Clear all completed todos
- 💾 Persists between sessions via `localStorage`
- 🎨 Clean, responsive dark UI

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Company file storage (MinIO / S3)

The app includes a **login-gated admin UI** at [`/admin`](http://localhost:3000/admin) for
uploading company documents, images, and any other files. Each upload can carry an optional
**prompt/note** (e.g. "Q2 finance reports for the board") that's stored with the file and shown
in the list. Storage is backed by a self-hosted [MinIO](https://min.io) (S3-compatible) server
that runs locally via Docker.

Files are **proxied through the Next.js API**, so MinIO never has to be exposed publicly —
the browser only ever talks to the app. Every file API requires a valid admin session.

### Admin sign-in

Open `/admin`, enter the password from `ADMIN_PASSWORD` (default `changeme`). A signed,
http-only session cookie is set for 12 hours. Rotating `ADMIN_PASSWORD` invalidates all
existing sessions. The old `/files` route now redirects to `/admin`.

### Start MinIO

```bash
cp .env.example .env.local   # adjust credentials/bucket if you like
docker compose up -d         # MinIO API on :9000, web console on :9001
```

The target bucket (`company-files`) is created automatically on first request.
The MinIO console is at [http://localhost:9001](http://localhost:9001) (login: `minioadmin` / `minioadmin`).

### Configuration (`.env.local`)

| Variable               | Default                  | Description                          |
| ---------------------- | ------------------------ | ------------------------------------ |
| `S3_ENDPOINT`          | `http://localhost:9000`  | MinIO/S3 endpoint                    |
| `S3_REGION`            | `us-east-1`              | S3 region                            |
| `S3_ACCESS_KEY`        | `minioadmin`             | Access key (MinIO root user)         |
| `S3_SECRET_KEY`        | `minioadmin`             | Secret key (MinIO root password)     |
| `S3_BUCKET`            | `company-files`          | Bucket files are stored in           |
| `S3_MAX_UPLOAD_BYTES`  | `52428800` (50 MB)       | Per-file upload size limit           |
| `ADMIN_PASSWORD`       | `changeme`               | Password for the admin UI            |
| `ADMIN_SESSION_SECRET` | `dev-secret-…`           | Signs the session cookie (set random in prod) |

> Point the `S3_*` values at any S3-compatible service (AWS S3, Cloudflare R2, …) to use it instead of MinIO.

### API (all require an admin session cookie)

| Method   | Route                          | Purpose                                  |
| -------- | ------------------------------ | ---------------------------------------- |
| `GET`    | `/api/admin/session`           | Check auth state                         |
| `POST`   | `/api/admin/session`           | Log in (`{ "password": "…" }`)           |
| `DELETE` | `/api/admin/session`           | Log out                                  |
| `GET`    | `/api/files`                   | List all files (with notes)              |
| `POST`   | `/api/files`                   | Upload (multipart: `file` repeatable, optional `note`) |
| `DELETE` | `/api/files?key=…`             | Delete a file                            |
| `GET`    | `/api/files/download?key=…`    | Download (add `&inline=1` to view in-browser) |

## Build for production

```bash
npm run build
npm start
```

## Deploy to Vercel

This app is ready to deploy on [Vercel](https://vercel.com) with zero configuration:

1. Push this repo to GitHub (already done).
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Click **Deploy** — Vercel auto-detects Next.js.

## Tech stack

- [Next.js 14](https://nextjs.org/)
- [React 18](https://react.dev/)
- Plain CSS (no UI framework)
