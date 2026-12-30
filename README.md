# DareToSend

DareToSend is a modern, moderation-first anonymous feedback platform built with **Next.js 16 (App Router)**, **Firebase Auth & Cloud Firestore**, and **Cloudflare Workers (`@opennextjs/cloudflare`)**.

## Quick Links (Local Brain & Docs)
- **[GEMINI.md](./GEMINI.md)** — Persistent project directives, UI invariants, security rules, and AI/dev brain
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Request flow diagram, repository directory map, and auth isolation model
- **[docs/DEV_NOTES.md](./docs/DEV_NOTES.md)** — Common commands, env var names, stack notes, and invariants
- **[docs/CLOUDFLARE_CHECKLIST.md](./docs/CLOUDFLARE_CHECKLIST.md)** — Cloudflare Workers deployment, Managed Challenge rule, and IG UTM/fbclid Cache Rule

## Local Development
```bash
npm install
npm run dev      # http://localhost:3000 (next dev --webpack)
npm run build    # Production build (32/32 routes)
```

## Architecture Highlights
- **Edge-to-Edge Responsive UI:** Full-webpage flat layouts (`320px`–`1920px+`), zero desktop-only blockers, slide-out mobile/tablet drawer, and global **JetBrains Mono** (`tabular-nums`) typography.
- **Isolated Public Auth:** Visitors on `/[username]` authenticate through an isolated `feedbackAuth` Firebase context (`feedback_session` cookie) without overwriting the host's main session.
- **Bot Defense & Quota Safety:** Cloudflare **Managed Challenge** at the edge (zero duplicate client Turnstile) + zero-DB `botGuard.ts` (honeypot silent drop, scraper UA block, same-origin check) + zero-extra-read daily quota returned directly from Firestore transactions.
- **Edge Caching:** `public/_headers` + `next.config.ts` immutable static asset caching and cached `200`/`404` responses on `GET /api/users/check/[username]`.

## Deployment (Cloudflare Workers)
1. Configure your 10 required variables/secrets from `.env.cloudflare` (see [docs/CLOUDFLARE_CHECKLIST.md](./docs/CLOUDFLARE_CHECKLIST.md)):
   - Server secrets: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
   - Public vars: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_SITE_URL`
2. Smoke-test locally: `npm run preview:cf`
3. Deploy: `npm run deploy:cf`
4. Enable the **Managed Challenge** and **Cache Public Profile Links** rules listed in [docs/CLOUDFLARE_CHECKLIST.md](./docs/CLOUDFLARE_CHECKLIST.md).

## License
DareToSend is released under the **DareToSend Community License v1.0** (source-available, non-commercial). See [LICENSE](./LICENSE) for full terms.
