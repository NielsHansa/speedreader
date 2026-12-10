# Speed Reader

RSVP speed reading app (Spritz-style ORP) — Node.js backend + React PWA.

**Live:** https://speedreader.nielshansa.com (geplant; via cloudflared-Tunnel)

## Spec & Recherche
- `SPEC.md` — vollständige Spezifikation (18 geklärte Entscheidungen)
- `RESEARCH.md` — Open-Source-Recherche (speeedy MIT als Referenz, LetoReader GPL nur Konzept)

## Entwicklung

```bash
# Backend
cd backend && npm install
node src/db/seed.js <admin-passwort>   # nur beim ersten Start
node src/server.js                      # PORT=3100

# Frontend
cd frontend && npm install && npm run build
```

Backend liefert das Frontend-Dist statisch aus, Health: `/api/health`.

## API (Kurzreferenz)
- `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/auth/invites` (admin), `POST /api/auth/register` (invite token)
- `GET/POST /api/items`, `PATCH/DELETE /api/items/:id`
- `POST /api/items/url` (Reader-Mode-Extraktion), `POST /api/items/upload` (PDF/TXT/MD)
- `POST /api/items/:id/progress` (exakte Wort-Position + %)
- `/api/admin/*` (users, invites, password reset)
