# DareToSend — Developer Notes & Quick Reference

## 1. Common Commands
```bash
npm run dev          # Local dev server (next dev --webpack — zero Turbopack settle warnings on Windows)
npm run build        # Production Next.js build (32/32 routes)
npm run start        # Serve production Next.js build locally
npm run build:cf     # Build OpenNext Cloudflare Worker bundle
npm run preview:cf   # Build + preview locally in workerd runtime
npm run deploy:cf    # Build + deploy to Cloudflare Workers
```

## 2. Environment Variables (Exact 10 Required)
- Local dev: `.env.local` (gitignored)
- Cloudflare upload source: `.env.cloudflare` (gitignored, all 10 verified non-empty)

**Server-only secrets (`firebase-admin`):**
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

**Client & runtime vars (`NEXT_PUBLIC_*`):**
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_SITE_URL`

> All 10 vars were wiped from Vercel (`predator14/daretosend`). `.vercel/` has been deleted.

## 3. Known Windows / Stack Notes
- **Webpack in dev:** `package.json` uses `next dev --webpack` (matching `gaurav-webdev-portfolio` & `proto`) to avoid Turbopack `waiting for the filesystem to settle` warnings on Windows NTFS.
- **No `@tailwindcss/typography` plugin:** Legal pages style `h1`, `h2`, `p`, `ul`, `ol`, `li`, `strong`, `a` via explicit Tailwind child selectors in `src/app/legal/layout.tsx`.
- **No `asChild` on `Button`:** Wrap `<Button>` inside `<a href="..." target="_blank" rel="noopener noreferrer">` instead of using `Button asChild`.
- **No Turnstile in code:** Cloudflare **Managed Challenge** handles bot verification at the edge. See [CLOUDFLARE_CHECKLIST.md](./CLOUDFLARE_CHECKLIST.md).
- **ESLint note:** `eslint-plugin-react-hooks` v7 flags 11 pre-existing `react-hooks/set-state-in-effect` patterns across older client effects (non-blocking for `next build` / `tsc`).

## 4. UI Invariants
- **Global font:** `JetBrains Mono` (`tabular-nums`) for all text (`font-sans`, `font-mono`, `body`).
- **Edge-to-edge:** Zero `max-w-* mx-auto` page wrappers on `header`, `main`, or `footer`.
- **Flat full-webpage layouts:** Zero `<Card>` wrappers in `src/app/`.
- **Dynamic links:** All `/[username]` links in Dashboard, Onboarding, and Sent History open in a new tab with an **Open** button.
