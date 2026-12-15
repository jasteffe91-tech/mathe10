# Korrektur Rillenreise für unterrichtslabor.jasteffe91.workers.dev

Problem: `/rillenreise/` lädt Skript und CSS von `/mathe10/rillenreise/…` (alte GitHub-Adresse) → 404, Seite bleibt leer.

Korrigiert (nur Pfade `/mathe10/rillenreise/` → `/rillenreise/`):
- `rillenreise/index.html` (Stand der Live-Seite inkl. Umzug-Skript)
- `rillenreise/index-DfBRoXA-.js` (Service-Worker-Registrierung)

Einbau: beide Dateien im Worker-Projekt über die bisherigen Dateien legen und neu deployen.
Besser dauerhaft: in der Quelle der Rillenreise (Vite) `base: '/rillenreise/'` setzen und neu bauen.
