# Speed Reader — Recherche Open-Source-RSVP/ORP-Komponenten

**Stand:** 2026-12-10 · Ergebnis der GitHub-/npm-Recherche

## Fazit (Kurzfassung)

Keine der gefundenen Komponenten ist als Direct-Dependency für unser Node.js+React-Projekt ideal.
Die beste Route: **Eigenbau-RSVP/ORP-Kern im Reader** (klein, genau auf unsere SPEC zugeschnitten),
bei **Text-Extraktion und Implementierungs-Referenzen** machen wir uns Best Practices von
fokusreifer Open Source zunutze.

## Kandidaten im Detail

### 1. DavideWiest/LetoReader ⭐ 319 (GPL-3.0) — aktiv
- „Self-hostable speed reader", Chunking (RSVP), Pacing, Highlighting, modern UI.
- **Import:** URL, Upload (.pdf, .md, .txt, .html, .epub), Clipboard.
- **Aber:** .NET Blazor-Stack (nicht Node/React), Fokus auf **Chunking** (Wortgruppen) statt streng Einzelwort.
- **Lizenz-Hinweis:** GPL-3.0. Direkte Code-Adaption würde die Lizenz auf unser Projekt ausweiten.
- Status: „maintenance mode" für neue Features, Bugs werden gefixt (letzte Aktivität 2026-11).
- **Wert:** Referenz für UX-/Chunking-/Pacing-Konzepte + Tabellen-/PDF-Handling-Referenz.

### 2. sami-29/speeedy ⭐ 69 (MIT) — sehr aktiv (letzte Commits 2026-09, Repo-Update 2026-12-07)
- **Genau unsere Technik:** RSVP + ORP-Alignment, lokale Persistenz, installierbare **PWA**.
- Custom RSVP-Engine mit adaptivem Timing, Satz-/Pausen-Weighting, Resume-from-progress mit Lookback.
- A11y: OpenDyslexic, Bionic, Irlen. Progressbar zum Springen. Focus-Mode.
- 100–1600 WPM (wir: 100–1200 in 25er-Stufen — kein Problem).
- **Aber:** React-basiert, Single-User/no-backend (local-first, kein Account/Server). Wir brauchen Multi-User-Backend.
- Lizenz MIT → **Referenz-Implementation im Detail problemlos verwendbar**.
- **Wert:** Blaupause für ORP-Berechnung, Pausen-Timing, PWA-Setup, Dyslexie-Fonts. Code kann (MIT) übernommen werden.

### 3. Weitere geprüfte, aber verworfen
- **anthonynosek/sprint-reader-chrome** ⭐ 274 (aktiv) — Chrome-Extension, kein PWA-Fit.
- **OnlyInAmerica/GlanceReader** ⭐ 517 — Android/Java, falsches Platform-Fit.
- **snowfluke/rsvp-speed-reader** — TS-Lib für RSVP-Tokens, letzte Release 2022, sehr kleines Maintainer-Fokus.
- **chislerr/rsvp-reader** — Desktop (TS), PDF/EPUB/MOBI/TXT — interessante Feature-Referenz, aber Desktop-App.
- **metafocus (npm)** — npm-Paket, zuletzt 2022 gepflegt, veraltet.
- **Spritz-Clones** (React.Spritz, spritz-js etc.) — alle 2014–2019 zuletzt gepflegt, veraltet.

## Empfohlene Architektur-Route

1. **Eigenbau RSVP/ORP-Kern** im Reader (Wort-Timing, ORP-Berechnung, Silben-Splitting, Fortschritt):
   klein (<500 LOC), genau auf unsere SPEC (Einzelwort, Pausen bei Satzzeichen, Fortschritt pro Wort,
   Weiterlesen am Satzanfang). Referenz: **speeedy** (MIT) — deren ORP/Pause-Logik dürfen wir direkt adaptieren.
2. **Text-Extraktion:**
   - PDF: `pdf-parse` / `pdfjs-dist` (Node) — nur textbasierte PDFs, klarer Fehler bei keinem Text.
   - URL: `@mozilla/readability` + `jsdom` (bewährter Reader-Mode-Standard) + eigene Tabellen-Regeln (B/C aus SPEC).
   - TXT/MD: direkt einlesen; MD → Text via `marked`-ähnlicher Konverter ohne Format-Tags.
3. **Backend/DB/Auth:** eigener Node-Stack wie familyapp (kein fertiges Produkt nötig).
4. **Lizenz-Richtlinie:** nur MIT/BSD/Apache-Komponenten übernehmen; GPL-3.0 (LetoReader) nur als Konzept-Referenz.

## Open Source-Liste (für spätere Nachrecherche dokumentiert)

| Repo | Stars | Lizenz | Aktuell | Status für uns |
|---|---|---|---|---|
| DavideWiest/LetoReader | 319 | GPL-3.0 | 2026-11 | Referenz, kein Code-Adopt |
| sami-29/speeedy | 69 | MIT | 2026-12 | Referenz + adaptierbar |
| anthonynosek/sprint-reader-chrome | 274 | MIT | 2025-09 | Extension-Fit, verworfen |
| OnlyInAmerica/GlanceReader | 517 | Apache? | 2021-09 | Android, verworfen |
| snowfluke/rsvp-speed-reader | 21 | MIT | 2026-11 | kleine TS-Lib, optional |
