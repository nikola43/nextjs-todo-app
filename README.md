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
