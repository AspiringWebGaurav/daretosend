# Cloudflare Deployment & Security Checklist (`daretosend`)

## 1. Domain
- Primary domain: **`daretosend.eu.cc`**
- Attach as a Custom Domain on the `daretosend` Cloudflare Worker.

---

## 2. Pre-Push / Pre-Deploy Checks
- Confirm `.env.local`, `.env.cloudflare`, `.open-next/`, and `.wrangler/` are **NOT** staged (`git status`).
- Run `npm run build` (`32/32` static pages, `0` errors).
- Smoke-test Workers runtime before switching DNS: `npm run preview:cf`.
- Deploy: `npm run deploy:cf`.

---

## 3. Variables & Secrets (from `.env.cloudflare` — all 10 non-empty)
Add all 10 in **Cloudflare Dashboard → Workers & Pages → `daretosend` → Settings → Variables and Secrets** (or `wrangler secret put` for secrets):

### Secrets (Server-Only — `firebase-admin`)
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

### Build + Runtime Vars (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_SITE_URL`

> Vercel env status: **WIPED** (`0` vars remaining on `predator14/daretosend`).

---

## 4. Cloudflare Security Rule — Managed Challenge
**Security → Security rules → Create rule**
- **Name:** `DareToSend Link & Send Managed Challenge`
- **Action:** `Managed Challenge`
- **Expression:**
```txt
(http.host eq "daretosend.eu.cc" and http.request.method eq "GET" and not starts_with(http.request.uri.path, "/_next/") and not starts_with(http.request.uri.path, "/api/") and not starts_with(http.request.uri.path, "/dashboard") and not starts_with(http.request.uri.path, "/admin") and not starts_with(http.request.uri.path, "/legal") and http.request.uri.path ne "/favicon.ico" and http.request.uri.path ne "/login") or (http.host eq "daretosend.eu.cc" and http.request.method eq "POST" and http.request.uri.path eq "/api/messages/send")
```
- **No Turnstile in app code:** Managed Challenge replaces it cleanly at the edge (`cf_clearance` cookie keeps follow-up navigation instant).

---

## 5. Cloudflare Cache Rule — Blazing Fast Instagram Bio Opens
Instagram appends unique `?utm_source=ig&fbclid=...` params per click. Ignoring query strings lets every bio click hit a warm edge cache:

**Caching → Cache Rules → Create rule**
- **Name:** `Cache Public Profile Links (Ignore IG UTM/fbclid)`
- **Expression:**
```txt
(http.host eq "daretosend.eu.cc" and http.request.method eq "GET" and not starts_with(http.request.uri.path, "/api/") and not starts_with(http.request.uri.path, "/dashboard") and not starts_with(http.request.uri.path, "/admin") and http.request.uri.path ne "/login")
```
- **Cache eligibility:** `Eligible for cache`
- **Edge TTL:** `Use cache-control header if present` (`s-maxage=120, stale-while-revalidate=86400`)
- **Cache key → Query string:** `Ignore query string`

---

## 6. Post-Deploy Verification
- Confirm `https://daretosend.eu.cc/gaurav?utm_source=ig&fbclid=test123` shows the **JetBrains Mono** edge-to-edge UI (not old Vercel Geist card layout).
- Confirm repeat GETs return `cf-cache-status: HIT`.
- Confirm `POST /api/messages/send` passes with real browser session and blocks automated `curl/` UAs (`403`).
