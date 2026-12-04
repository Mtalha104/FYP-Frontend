# Amanat Frontend
React + Vite + TypeScript UI for the Amanat gold-backed RWA platform (formerly GoldPAS). Backend: https://github.com/Mtalha104/goldpas-rwa-backend

## Run
1. Start the backend (see its README) on http://localhost:8000 — `CORS_ORIGINS=["http://localhost:5173"]` is already its default.
2. `cp .env.example .env` (set `VITE_API_BASE_URL` if the backend is elsewhere)
3. `npm install && npm run dev` → http://localhost:5173
4. Sign in with `maker@goldpas.pk`, `checker@goldpas.pk`, `treasury@goldpas.pk`, `shariah@goldpas.pk`, `investor1@goldpas.pk` (password `password123`).

## Backend endpoints used
`/api/iam/*` · `/api/custody/bars` · `/api/lookups/*` · `/api/tokenization/*` · `/api/portfolio/*` · `/api/settlement/*` · `/api/succession/*` · `/api/dashboard/kpis` · `/api/logs`
