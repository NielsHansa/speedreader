# Changelog

## v0.1.0 — 2026-12-10

**Projekt-Scaffold + Backend komplett funktional**

- Backend: Express + sql.js SQLite, JWT-Auth (30d), Invite-System, Admin-Routen
- Bibliothek: Items CRUD, URL-Import (Readability), PDF/TXT/MD-Upload, Fortschritt exakt pro Wort
- RSVP-Kern: ORP-Heuristik, Satzzeichen-Pausen, Silben-Splitting >13 Zeichen, Satz-Navigation
- Frontend: React PWA (vite-plugin-pwa), i18n-Struktur, Login, Bibliothek, Reader, Admin-Panel
- E2E-Smoke grün: Login → URL-Import (Wikipedia) → Fortschritt → Liste → WPM-Patch

## v0.2.0 — 2026-12-10 (2. Tag)

**Deployment + Feinschliff — App öffentlich live**

- LaunchAgent `ai.speedreader` (Port 3100, KeepAlive)
- cloudflared-Ingress `speedreader.nielshansa.com` → localhost:3100, CNAME-Route angelegt
- Touch-Gesten im Reader sauber implementiert (Swipe = Satz vor/zurück, Tap = Play/Pause)
- Theme-Toggle (hell/dunkel), OpenDyslexic-Font eingebunden
- Settings-API (`PATCH /api/settings`): globales WPM-Default, Schriftgröße, Dyslexie, Theme
- Tags-Editor (Titel + Tags inline bearbeitbar)
- dotenv für JWT_SECRET (.env, 600)
