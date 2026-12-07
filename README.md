# Projekt-Hub

Leichtgewichtige statische Website zum Tracken deiner Projekte und zum Teilen wichtiger Infos & Links – vorbereitet für **Cloudflare Workers Static Assets**.

## Inhalte anpassen

Alle Inhalte liegen gebündelt in einer einzigen Datei:

- `public/data/site-data.json`
  - `profile`: Name, Rolle, Status, Bio, Standort, E-Mail, Fokus-Themen & Social Links
  - `importantInfos`: Wichtige Hinweise, Ressourcen & Links
  - `projects`: Projekte mit Status (`active`, `planned`, `paused`, `completed`), Fortschritt (`0–100`), Tags, Meilensteinen, Updates & Links

Du kannst diese Datei direkt bearbeiten oder im Chat Änderungen anfordern (z. B. *„Füge Projekt X hinzu“* oder *„Setze Projekt Y auf 90 %“*).

## Lokal testen & auf Cloudflare deployen

```bash
# Lokal starten (Cloudflare Workers Dev Server)
npm run dev

# Auf Cloudflare Workers deployen
npm run deploy
```
