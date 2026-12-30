# DareToSend — Architecture & Directory Map

## 1. High-Level Request Flow
```text
Visitor / Instagram Bio (?utm_source=ig&fbclid=...)
  │
  ▼
Cloudflare Edge (Managed Challenge + Cache Rule ignoring query strings)
  │
  ├── Static assets (/_next/static/*, /favicon.ico) ──► ASSETS binding (immutable)
  ├── GET /api/users/check/[username] ────────────────► Cached 200 (5m) / 404 (2m)
  ├── Protected routes (/dashboard*, /admin*) ────────► src/proxy.ts (cookie check)
  │                                                      └─► Server layout getSessionUser()
  └── POST /api/messages/send ────────────────────────► botGuard.ts (0 DB writes on bots)
                                                         └─► sendMessage.ts
                                                              ├─ moderation/pipeline.ts
                                                              ├─ rateLimit/incrementCounter.ts (returns quota)
                                                              └─ Firestore batch write (messages + unreadCount)
```

## 2. Repository Map
```text
daretosend/
├── docs/
│   ├── ARCHITECTURE.md          # System flow & directory map (this file)
│   ├── CLOUDFLARE_CHECKLIST.md  # CF Workers env, Managed Challenge & Cache rules
│   └── DEV_NOTES.md             # Local dev commands, quirks, & conventions
├── public/
│   └── _headers                 # Cloudflare static asset cache & security headers
├── src/
│   ├── app/
│   │   ├── [username]/          # Public anonymous feedback composer (edge-to-edge)
│   │   ├── admin/               # Admin panel (overview, users, moderation, config)
│   │   ├── api/                 # Route handlers (auth, messages, moderation, users, admin)
│   │   ├── dashboard/           # User dashboard (overview, inbox, sent, onboarding)
│   │   ├── legal/               # 8 legal pages with explicit typography layout
│   │   ├── login/               # Google Sign-In split layout
│   │   ├── globals.css          # Tailwind base + JetBrains Mono tabular-nums
│   │   ├── layout.tsx           # Root layout (JetBrains_Mono font, LoadingProvider)
│   │   └── page.tsx             # Landing page
│   ├── components/
│   │   ├── layout/              # DashboardLayout, Sidebar (desktop + mobile drawer), loaders
│   │   └── ui/                  # Reusable primitives (button, badge, input, table, etc.)
│   ├── context/                 # LoadingContext
│   ├── domains/                 # Business logic (auth, messages, moderation, rateLimit, users, admin, audit)
│   ├── hooks/                   # useAuth, useRealtimeInbox, useUnreadCount
│   ├── lib/                     # Firebase clients/admin, botGuard, apiResponse, env, constants, utils
│   ├── types/                   # Shared TypeScript interfaces
│   └── proxy.ts                 # Optimistic redirect guard for /dashboard* & /admin*
├── vendor/
│   └── node-domexception/       # Local override shim (package.json overrides)
├── GEMINI.md                    # Persistent project directives & AI/dev brain
├── README.md                    # Public overview & Cloudflare setup guide
├── next.config.ts               # Next.js 16 config & security/cache headers
├── open-next.config.ts          # OpenNext Cloudflare adapter config
└── wrangler.jsonc               # Cloudflare Worker config
```

## 3. Auth Isolation Model
- **Main session (`/` → `/dashboard`, `/admin`):** Firebase client (`src/lib/firebase/client.ts`) + `session` cookie.
- **Public feedback session (`/[username]`):** Isolated Firebase app (`src/lib/firebase/feedbackClient.ts`) + `feedback_session` cookie (sent via `x-auth-context: feedback` header). Prevents visitors who sign in to send feedback from hijacking/replacing the host's main dashboard session.
