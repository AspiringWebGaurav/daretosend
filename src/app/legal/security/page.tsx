import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Security | DareToSend',
    description: 'Security architecture, bot defense, session isolation, and responsible disclosure for DareToSend.',
};

export default function SecurityPage() {
    return (
        <>
            <h1>Security Overview</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Security Contact: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Security Architecture</h2>
            <p>
                <strong>DareToSend</strong> (<a href="https://daretosend.eu.cc">daretosend.eu.cc</a>), operated by <strong>Gaurav Patil</strong>, is architected with defense-in-depth across the Cloudflare edge, Next.js server routes, and Firebase/Firestore backend.
            </p>

            <h2>2. Key Technical Safeguards</h2>
            <ul>
                <li><strong>Transport &amp; Edge Protection:</strong> All traffic is served over HTTPS/TLS through <strong>Cloudflare Workers</strong> with <strong>Managed Challenge</strong> protecting public profile links and message submission endpoints.</li>
                <li><strong>Security Headers:</strong> Responses enforce <code>X-Content-Type-Options: nosniff</code>, <code>X-Frame-Options: DENY</code>, <code>Referrer-Policy: strict-origin-when-cross-origin</code>, and <code>Permissions-Policy: camera=(), microphone=(), geolocation=()</code>.</li>
                <li><strong>Session Isolation:</strong> Main dashboard sessions (<code>session</code>) and public feedback sessions (<code>feedback_session</code>) use separate HTTP-only, <code>SameSite=Lax</code>, <code>Secure</code> cookies (5-day expiry) verified server-side via Firebase Admin SDK.</li>
                <li><strong>Role-Based Access Control (RBAC):</strong> Admin routes require server-verified session cookies and custom JWT role claims (<code>admin</code> / <code>super_admin</code>). All <code>src/proxy.ts</code> checks are backed by true server-side verification in layouts and API handlers.</li>
                <li><strong>Reserved Username Protection:</strong> System routes (<code>admin</code>, <code>api</code>, <code>dashboard</code>, <code>legal</code>, <code>login</code>, etc.) cannot be claimed by users.</li>
                <li><strong>Atomic Firestore Transactions:</strong> Username claims, daily rate-limit increments, message read/unread toggles, and deletions execute inside atomic transactions to prevent race conditions and counter drift.</li>
                <li><strong>Zero-DB Bot Guard:</strong> Hidden honeypot traps, scraper User-Agent blocking, and same-origin checks reject abusive traffic before touching Firestore.</li>
                <li><strong>Negative Edge Caching:</strong> Unknown username lookups return cached <code>404</code> responses (<code>s-maxage=120</code>) to shield Firestore from enumeration scans.</li>
            </ul>

            <h2>3. Responsible Disclosure (Do&apos;s and Don&apos;ts)</h2>
            <h3>Do&apos;s</h3>
            <ul>
                <li>Report suspected vulnerabilities privately to <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a> with clear reproduction steps.</li>
                <li>Give us reasonable time to investigate and deploy a fix before public disclosure.</li>
            </ul>
            <h3>Don&apos;ts</h3>
            <ul>
                <li>Do not perform denial-of-service (DDoS) attacks, automated load testing, or spam flooding against production.</li>
                <li>Do not access, modify, or exfiltrate other users&apos; messages or account data during testing.</li>
                <li>Do not exploit vulnerabilities for financial gain or ransom.</li>
            </ul>
        </>
    );
}
