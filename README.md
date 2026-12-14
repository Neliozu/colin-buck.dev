# colin-buck.dev — Personal Portfolio & Project Hub

Live site: **[colin-buck.dev](https://colin-buck.dev)**

My personal portfolio and project tracker where I document active projects, dev logs (e.g. my Linux homeserver, web apps, and game dev), and milestones. Built to stay lightweight, privacy-friendly, and editable directly in the browser without a heavy CMS.

## Features

- **Bilingual (DE / EN):** Instant language switch backed by structured JSON (`site-data.json` & `site-data.en.json`).
- **Privacy-first:** Self-hosted fonts (`Newsreader`, `IBM Plex Sans`, `IBM Plex Mono`), no third-party trackers, built-in privacy modal.
- **Built-in Admin CMS:** Password-protected browser interface on a configurable secret route (`ADMIN_PATH`) to edit projects, add dev-log entries, upload screenshots, and publish changes live to Cloudflare KV.
- **Security hardening:**
  - Server-side session verification using HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Strict` cookies.
  - Constant-time password & signature comparison via Web Crypto (`SHA-256`).
  - Per-IP login rate limiting in Cloudflare KV (max. 5 failed attempts per 15 minutes).
  - Automatic security alert emails via Cloudflare Email Service (`send_email` binding) on lockout.

## Tech Stack

- **Frontend:** Vanilla HTML, CSS, JavaScript (zero build step, zero framework overhead)
- **Backend & Hosting:** [Cloudflare Workers](https://workers.cloudflare.com/) + Workers Static Assets (`run_worker_first` for `/data/*`, `/api/*`, `/uploads/*`, `/admin`)
- **Storage:** Cloudflare KV (`CONTENT_KV`) for live-edited JSON content, uploaded images, and rate-limit counters
- **Email Alerts:** Cloudflare Email Routing & Workers `send_email` binding

## Project Structure

```text
├── src/
│   └── worker.js           # Cloudflare Worker (API, Auth, Rate Limiting, KV, Email Alerts)
├── public/
│   ├── index.html          # Main portfolio page
│   ├── app.js              # Rendering, filtering, DE/EN switching, project modal
│   ├── styles.css          # Theme & responsive layout (light/dark mode)
│   ├── admin.html          # Protected Admin UI (/admin)
│   ├── admin.js            # Admin dashboard logic (CRUD, image uploads, unsaved-change guard)
│   ├── data/               # Default static DE/EN JSON fallback
│   ├── fonts/              # Self-hosted WOFF2 fonts
│   └── images/             # Static project screenshots
└── wrangler.jsonc          # Cloudflare Workers configuration
```

## Local Development & Deployment

```bash
# Run locally with Wrangler
npm run dev

# Set required Worker secrets (one-time setup)
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ADMIN_SESSION_SECRET
npx wrangler secret put ADMIN_PATH   # e.g. /your-custom-admin-route

# Deploy to Cloudflare Workers
npm run deploy
```

> **Note:** Credentials (`ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`) are stored exclusively as encrypted Cloudflare Worker Secrets and are never committed to this repository.
