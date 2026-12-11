# Changelog

## v0.4.0 — 2026-12-11

**Invite-System komplett & Admin-Komfort**

- Registrierungs-Seite: Eingeladene öffnen den Invite-Link, sehen ihren vorgegebenen Namen und setzen ihr eigenes Passwort (min. 8 Zeichen, 2× zur Sicherheit) — danach direkt eingeloggt in der Bibliothek
- Login erkennt `?invite=…`-Links und leitet automatisch zur Registrierung weiter
- Invite-Widerruf: Offene Invites lassen sich im Admin-Panel widerrufen (Link wird unbrauchbar); neue Endpunkte `DELETE /api/admin/invites/:id` und `GET /api/auth/invite-info` (Gültigkeitsprüfung ohne Token-Verbrauch)
- Copy-&-Paste: Invite-Link direkt nach dem Erstellen und für offene Invites in der Liste kopierbar (mit „✓ Kopiert“-Bestätigung, Clipboard-Fallback für Safari)
- Sicher entfernt: `RESEARCH.md` aus dem Repository (interne Recherche-Notizen, lokal weiterhin vorhanden)

## v0.3.1 — 2026-12-11

**Bugfix-Runde nach Abnahme-Feedback**

- Fix: `Clear-Site-Data`-Header löschte den Login-Token bei jedem Seitenaufruf (ständiger Re-Login) — entfernt
- Fix: ReferenceError in der Bibliothek bei URL-Items mit vollem URL-Titel als Name
- Fix: Legasthenie-Schriftart wirkt ausschließlich auf das Wort im Lesefeld (nicht die ganze UI)
- Härtung: Admin-Rolle nicht mehr per API setzbar; `/admin` leitet Nicht-Admins zur Bibliothek; Invite-User immer `role=user`
- Robustheit: ErrorBoundary mit lesbarer Fehlermeldung statt weißem Screen; sanfter 401-Redirect

## v0.3.0 — 2026-12-10 (Abend)

**UI-Runde nach erstem Feedback**

- Farbloser Header-Balken auf allen Seiten (App-Accent), „Speed Reader“ als Link zur Startseite
- Einheitliche, kleine graue Breadcrumbs unter dem Balken
- Dark-Mode-Toggle in den Header-Balken (persistiert als User-Setting)
- RSVP-Lesefeld: Höhe folgt der Schriftgröße, Wort exakt zentriert
- Suchfeld über die volle Seitenbreite
- URL-Imports ohne erkennbaren Titel: gekürzte URL als Name („Host · Slug-Titel…“), im Backend gespeichert
- Fix aus dem Nachmittag: Admin-Link + Logout im Header, SW/Cloudflare-Cache-Fix für PWA-Updates
- Hotfix: `Clear-Site-Data`-Header löschte bei jedem Service-Worker-Fetch den Login-Token (ständiger Re-Login) — entfernt; Theme-Testwert in DB zurückgesetzt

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
