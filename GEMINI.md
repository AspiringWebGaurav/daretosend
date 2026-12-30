# DareToSend — Project Directives & Brain (`GEMINI.md`)

## 1. Stack & Architecture
- **Framework:** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5`.
- **Styling:** Tailwind CSS `3.4.19`, `tailwindcss-animate`, `framer-motion` `15.0.3`, `lucide-react`, `@radix-ui/*`.
- **Backend / Data:** Firebase Auth (Google Sign-In + isolated `feedbackAuth` context for `/[username]`), Cloud Firestore via `firebase-admin` `14.7.0`.
- **Hosting Target:** **Cloudflare Workers** via `@opennextjs/cloudflare` + `wrangler` (migrated off Vercel; all 10 Vercel env vars have been wiped).
- **Dev Server:** `npm run dev` runs `next dev --webpack` (matching `gaurav-webdev-portfolio` & `proto`) to avoid Windows Turbopack watcher settle warnings.
- **Production Build:** `npm run build` (`32/32` routes) and Cloudflare build `npm run build:cf` / `npm run preview:cf` / `npm run deploy:cf`.

## 2. Design System & Non-Negotiable UI Rules
- **Global Typography (`JetBrains Mono`):** Exact `support-coffee` email receipt font (`next/font/google`, weights `400, 500, 600, 700`, `tabular-nums`) applied globally to `font-sans`, `font-mono`, and `body` (all `a–z`, `0–9`, headings, buttons, inputs, footer).
- **Full-Webpage Edge-to-Edge Layouts (NO card-boxed pages):**
  - Never wrap entire pages in floating `<Card>` / `rounded-3xl shadow-2xl` boxes.
  - Never constrain full-page `header`, `main`, or `footer` with `max-w-* mx-auto`. Use `w-full px-4 sm:px-6 lg:px-10 xl:px-12` so layouts span `0..innerWidth` from `320px` to `1920px+`.
  - Use clean hairline dividers (`border-t`, `border-b`, `md:border-l`, `divide-y`) between open sections.
  - Only keep compact inline UI elements (message items, phone mockup, auth modal) styled as contained components.
- **No Desktop-Only Blockers:** Never re-introduce `DeviceGate` or `DesktopOnlyWrapper` (deleted). Mobile/tablet navigation uses the slide-out drawer in `Sidebar.tsx` + `DashboardLayout.tsx`.
- **Ambient Background Blobs:** Always clip inside `fixed inset-0 overflow-hidden pointer-events-none` so blurs never add ghost scroll height on `<lg` viewports.
- **Clean Chrome:**
  - Keep hero badge (*"The standard for honest conversations"*) removed on `/`.
  - Keep `User Not Found` (`/[username]`) free of warning triangle circle, `404 • Profile unavailable` label, and red radial blur.
  - Keep `Login to Send` modal free of the top purple gradient stripe.
- **Dynamic User Links:** All `/[username]` links in Dashboard, Onboarding, and Sent History open in a new tab (`target="_blank" rel="noopener noreferrer"`) with dedicated **Open** buttons alongside **Copy**.
- **Public Feedback Page (`/[username]`):**
  - Single-frame desktop fit (`1440×900`, `1280×720`, `1920×1080`), natural scroll on `<lg` with zero horizontal overflow (`320px+`).
  - Spring-morph `Dispatch` button (`Idle` → `Sending...` → green `Sent!`) + inline non-overflowing delivery/rate-limit/session-expired banners.
  - Shared `layoutId="identity-toggle-pill"` spring switch between `Incognito` and `Named`.
  - Direct **Sign in to view history** CTA in Recent Messages empty state; touch-visible `Copy` / `Edit & Resend` actions.
  - Keep `id="feedback-message" name="message"` and `focus:outline-none` on the composer textarea.
- **Legal Pages (`/legal/*`):** Maintain explicit Tailwind typography selectors in `src/app/legal/layout.tsx` (no `@tailwindcss/typography` plugin installed) and `text-muted-foreground` subtitles (never `text-white/50` on light background).
- **OTP UI Note:** No OTP/2FA flow exists yet (Google Sign-In only). If an email OTP or 2FA screen is ever added, use `/otp-ui` (`SplitEmailOtpField` / `SplitOtpOnlyField`).

## 3. Security, Bot Defense & Quota Rules
- **NO Turnstile / CAPTCHA in app code:** Cloudflare **Managed Challenge** handles bot verification at the edge. Never re-add duplicate client CAPTCHAs.
- **Strict Incognito Policy (NO Forced Login):** Visitors sending in `Incognito` (`identityMode: "anonymous"`) MUST be able to send directly **without** logging in — never add a login modal/401 gate on anonymous sends. Only `Named` (`username`/`custom`) sends require authentication.
- **Zero-DB Bot Guard (`src/lib/security/botGuard.ts`):** Runs before any Firestore read/write on `POST /api/messages/send`:
  - Hidden `website` honeypot field → silent `200 { delivered: true }` (0 DB writes).
  - Known scraper/scripting User-Agent block (`403`).
  - Same-origin `Origin` check (`403`).
  - `getClientIp()` prefers `cf-connecting-ip`.
- **Zero-Extra-Read Rate Limit Quota:** `incrementCounter` returns `{ used, remaining, limit }` directly from its existing Firestore transaction (0 extra reads). HTTP `429` shows inline daily-limit reset banner (`00:00 UTC`); HTTP `401` preserves draft and prompts **Sign in again**.
- **Edge Caching:**
  - `public/_headers` + `next.config.ts`: immutable `/_next/static/*`, cached `/favicon.ico`, baseline security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`, `Permissions-Policy`).
  - `GET /api/users/check/[username]`: caches both `200` (`s-maxage=300`) and `404` (`s-maxage=120`) to shield Firestore from bot scans.

## 4. Environment & Secrets Rules
- **Local dev:** `.env.local` (gitignored).
- **Cloudflare upload source:** `.env.cloudflare` (gitignored, exact 10 non-empty vars — zero empty keys, zero Vercel/Turbo system vars).
- **Never** commit `.env*`, `.open-next/`, `.wrangler/`, or print secret values in logs/chat.
- **Vercel:** All 10 env vars wiped from `predator14/daretosend` (`production` and `preview`).

## 5. Key Config Files & Docs
- `docs/ARCHITECTURE.md` — Full system flow, directory map, and auth isolation model.
- `docs/CLOUDFLARE_CHECKLIST.md` — Cloudflare Workers deploy, Managed Challenge & Cache rules.
- `docs/cloudflare-deployment.md` — Canonical Cloudflare Workers + OpenNext deployment reference (`daretosend.eu.cc`, `NODE_VERSION=22`, WAF rules, env names, Windows gotchas).
- `docs/DEV_NOTES.md` — Commands, env vars, and Windows/stack notes.
- `next.config.ts` — `projectRoot`, `allowedDevOrigins`, `outputFileTracingRoot`, `agentRules: false`, security headers, `/:username` cache header.
- `open-next.config.ts` — OpenNext Cloudflare adapter (`staticAssetsIncrementalCache`).
- `wrangler.jsonc` — Worker `daretosend`, `nodejs_compat`, `global_fetch_strictly_public`, `ASSETS`, `observability` (`0.1`).
- `public/_headers` — Static asset edge cache & security headers.
- `src/proxy.ts` — Optimistic cookie redirect gate for `/dashboard*` & `/admin*`.
