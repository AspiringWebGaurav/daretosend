# Cloudflare Workers Deployment Guide — DareToSend (`daretosend.eu.cc`)

## Platform & Repository
- **Platform:** Cloudflare Workers + OpenNext (`@opennextjs/cloudflare`)
- **CI / Deployment:** Cloudflare Workers Builds (Linux CI)
- **Repository:** `AspiringWebGaurav/daretosend` (`main`)
- **Production Domain:** `https://daretosend.eu.cc`
- **Worker Name:** `daretosend` (`workers_dev: false`, `preview_urls: false`)

## Build & Deploy Configuration
- **Build Command:** `npm run build:cf`
- **Deploy Command:** `npx wrangler deploy`
- **Recommended Node Version:** `NODE_VERSION=22`

## Bindings & Runtime Config
- **Assets Binding:** `ASSETS` pointing to `.open-next/assets`
- **Compatibility Flags:** `nodejs_compat`, `global_fetch_strictly_public`
- **Incremental Cache:** `staticAssetsIncrementalCache` (`open-next.config.ts`)
- **Next.js Config (`next.config.ts`):**
  - `images.unoptimized: true`
  - `serverExternalPackages: ["firebase-admin"]`
  - `experimental.optimizePackageImports: ["lucide-react", "framer-motion", "date-fns"]`
  - Edge cache headers for `/icon.svg`, `/apple-icon.png`, `/favicon.ico`, and dynamic `/:username`
- **Static Asset Headers (`public/_headers`):** immutable `/_next/static/*`, cached icons, baseline security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control`).

## Environment Variables & Secrets (Names Only — Never Commit Values)

### Build-Time (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_SITE_URL` (`https://daretosend.eu.cc`)

### Runtime Secrets
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_SITE_URL` (`https://daretosend.eu.cc`)

## Cloudflare WAF / Security & Redirect Rules
- **Rule #1 (`Allow Auth Session` — Skip):**
  - Expression: `(http.request.uri.path eq "/api/auth/session")`
  - Action: Skip remaining custom rules and managed rules.
- **Rule #2 (`Challenge Visitors` — Managed Challenge):**
  - Expression: `(http.request.uri.path ne "/api/auth/session")`
  - Action: Managed Challenge.
- **`www` Redirect:**
  - DNS `A` record: `www` → `192.0.2.1` (Proxied)
  - Redirect Rule: `Hostname equals www.daretosend.eu.cc` → `https://daretosend.eu.cc/` (`301`, preserve query string).

## External Allowlists
- **Firebase Auth:** Add `daretosend.eu.cc` under *Authentication → Settings → Authorized domains*.
- **Google Cloud API Key HTTP Referrers (if restricted):** Allow `https://daretosend.eu.cc/*`.

## Known Gotchas
- **Windows `EPERM` symlink error:** Running `opennextjs-cloudflare build` natively on Windows fails at `symlinkSync` on `vendor/node-domexception` without Developer Mode. Build via **Cloudflare Workers Builds (Linux CI)** or **WSL**.
- **`src/proxy.ts` warning:** Triggers OpenNext's experimental Node.js middleware warning (non-blocking).
- **`getBaseUrl()` fallback:** `src/lib/env.ts` falls back to `http://localhost:3000` if `NEXT_PUBLIC_SITE_URL` is missing at build or runtime — always set `NEXT_PUBLIC_SITE_URL=https://daretosend.eu.cc` in both build variables and runtime environment.
- **Secret Hygiene:** Never commit `.env.local` or `.env.cloudflare`.
