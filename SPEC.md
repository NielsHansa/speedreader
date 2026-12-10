# Speed Reader — Spezifikation (V1)

**Stand:** 2026-12-10 · Alle Entscheidungen mit Niels im Telegram-Topic „Speed Reading App" geklärt.

## 1. Überblick

- **App-Name:** Speed Reader
- **Technik:** RSVP (Rapid Serial Visual Presentation) — Wörter einzeln an fester Position, ORP (Optimal Recognition Point) rot markiert. Pionier: Spritz.
- **URL:** https://speedreader.nielshansa.com (öffentlich, via cloudflared-Tunnel)
- **Hosting:** Mac mini (wie familyapp), Node.js-Backend + React-Frontend als PWA, Mobile-First-Design.
- **Repo:** `NielsHansa/speedreader`, Konventionen wie familyapp (Squash-Historie, GitHub-Releases, Privacy-Gate).

## 2. Auth & User-Verwaltung

- Login mit Username + Passwort, Multi-User.
- **Keine offene Registrierung.** Accounts nur per Admin-Panel anlegen oder per Invite-URL einladen.
- Passwort-Reset: Admin setzt im Admin-Panel neu (V1). E-Mail-Reset ggf. später.
- Session: 30 Tage, verlängert sich bei Nutzung.
- Absicherung wegen öffentlicher URL: HTTPS (via Cloudflare), Rate-Limiting auf Login, sicheres Session-Handling.
- Admin-Rolle (Niels) für Admin-Panel.

## 3. Bibliothek

- **Pro User privat.** Keine geteilten Inhalte.
- Eintrag-Typen: Upload-Dateien (PDF, TXT, MD) und gespeicherte URLs.
- Metadaten: Titel, Tags/Thema, Datum (hinzugefügt/letzte Nutzung).
- **URL-Import:** reiner Artikeltext (Reader-Mode-Extraktion). Bilder werden ignoriert.
  - Tabellen ≤ ~5 Zeilen: als Fließtext rekonstruieren.
  - Tabellen > ~5 Zeilen: Platzhalter-Hinweis „[Tabelle: N Zeilen — im Original ansehen]" + Link zur Original-URL in der Bibliothek.
- **PDF:** nur textbasierte PDFs, kein OCR. Gescannte PDFs → klare Fehlermeldung.
- Upload-Limits: PDF 50 MB, TXT/MD 10 MB.
- Verwaltung: Bearbeiten (Titel, Tags), Löschen mit Bestätigung.
- Sortierung: Default „Zuletzt gelesen", umschaltbar (Titel, Datum hinzugefügt).
- Suche nach Titel + Filter nach Tags.
- Favoriten/Archivieren: **V2**.

## 4. Text-Konvertierung

- Alle Einträge werden in ein „text only"-Format für RSVP/ORP konvertiert.
- Sätze/Tokenisierung so aufbereitet, dass Wort-Positionen stabil bleiben (wichtig für Fortschritt).
- Sehr lange Wörter (> ~13 Zeichen): automatisches Silben-Splitting, Anzeige als zwei Frames (z. B. „Donaudampf-" + „schifffahrt…").

## 5. RSVP-Reader

- Wörter einzeln an fester Position; **ORP-Buchstabe rot**.
- **Streng Einzelwort** (keine Wortgruppen-Frames).
- **Satzzeichen-Pausen:** Komma +40 ms, Punkt +150 ms (Satzende-Verzögerung).
- Steuerung: **Start / Pause / Stop**.
- **Live-Geschwindigkeit** während des Lesens änderbar.
- Navigation:
  - Satz wiederholen (aktiver Satz von vorne),
  - satzweise zurück/vor,
  - Touch-Gesten (links = zurück, rechts = vor, Mitte = Pause) + Buttons,
  - Tastatur am Mac (Space = Pause, Pfeile = springen).

## 6. Geschwindigkeit

- Bereich 100–1200 WPM, Stufen von 25.
- Default 300 WPM.
- **Globales User-Default** + **pro Eintrag überschreibbar**.
- Live anpassbar während der Präsentation.

## 7. Lesefortschritt

- Position exakt **pro Wort** gespeichert.
- **Weiterlesen startet am Anfang des aktuellen Satzes** (Kontext-Verständnis).
- Anzeige als **Prozentsatz** pro Eintrag.

## 8. PWA & Darstellung

- PWA auf dem Mac mini lauffähig, installierbar auf Smartphone; Mobile-Design-Prinzipien.
- Pufferung V1: Standard (Text im Speicher/Browser-Cache für flüssiges RSVP). **Voll-Offline = V2** (IndexedDB/Service Worker + Fortschritts-Sync).
- Dark Mode umschaltbar, **Default: hell**.
- Schriftgröße: 4 Stufen.
- **Legasthenie-Schriftart** wählbar (z. B. OpenDyslexic).
- App-Sprache: Deutsch; **i18n-Struktur von Anfang an** (Erweiterung vorbereitet).

## 9. Deployment

- LaunchAgent am Mac mini (Muster familyapp), eigener Port (nicht 3000 — LRN-20261125-002).
- Frontend-Build ist Pflichtteil jedes Deploys.
- DB-Snapshot vor jedem Deploy; Prod-DB-Schutz-Regeln beachten.
- cloudflared-Hostname `speedreader.nielshansa.com` ergänzen (sudo-Schritte → Niels).
- Health-Check-Endpunkt.

## 10. V2-Ideen (nicht in V1)

- Voll-Offline mit Fortschritts-Sync
- Favoriten & Archivieren
- E-Mail-Passwort-Reset
- OCR für gescannte PDFs

## 11. Nächste Schritte

1. Recherche: maintenance-taugliche Open-Source-RSVP/ORP-Komponenten (GitHub), Fallback: Eigenbau-ORP-Kern.
2. Projekt-Scaffold (backend/frontend, DB-Schema, Auth-Grundgerüst).
3. RSVP-Kern-Implementierung (ORP-Berechnung, Timing-Engine).
4. Bibliothek + Uploads + URL-Extraktion.
5. Admin-Panel + Invites.
6. PWA-Packaging, Design, i18n.
7. Deployment (LaunchAgent + Tunnel) + Livetest.
