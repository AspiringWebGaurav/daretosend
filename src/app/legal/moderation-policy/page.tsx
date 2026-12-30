import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Moderation Policy | DareToSend',
    description: 'How DareToSend moderates messages, enforces rate limits, handles shadow-bans, and protects users.',
};

export default function ModerationPolicyPage() {
    return (
        <>
            <h1>Moderation Policy</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Operator: Gaurav Patil &bull; Appeals &amp; Reports: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Moderation Philosophy</h2>
            <p>
                DareToSend is a moderation-first platform designed to protect recipients from abuse while keeping genuine anonymous feedback fast and friction-free. We combine edge security, automated checks, and administrative controls rather than relying on a single filter.
            </p>

            <h2>2. Active Protection Layers</h2>
            <ul>
                <li><strong>Edge Bot Defense (Cloudflare):</strong> Managed Challenge protects public profile links and <code>POST /api/messages/send</code> from automated scrapers and spam floods before traffic hits our servers.</li>
                <li><strong>Zero-DB Bot Guard:</strong> Hidden honeypot fields silently drop bot submissions with zero database writes; known scripting User-Agents and cross-origin spam POSTs are blocked with HTTP <code>403</code>.</li>
                <li><strong>Rate Limits &amp; Cooldowns:</strong> A client-side <strong>15-second post-send cooldown</strong> (persisted in <code>localStorage</code>) plus server-side atomic daily send limits (<code>incrementCounter</code>, resetting at <code>00:00 UTC</code>) prevent rapid flooding.</li>
                <li><strong>Pre-Delivery Hard Blocks:</strong> Self-send attempts, maintenance mode, and shadow-banned senders are blocked or silently dropped before reaching a recipient&apos;s inbox.</li>
                <li><strong>Automated Content Checks:</strong> Configurable keyword filtering and optional AI moderation hooks flag potentially harmful wording and display warnings to senders.</li>
                <li><strong>Admin Review &amp; Audit Logs:</strong> Administrators can review flagged queues, approve/reject items, suspend or ban accounts, adjust platform rate limits, and record actions in immutable server-side audit logs.</li>
            </ul>

            <h2>3. Recipient Controls</h2>
            <ul>
                <li>Recipients can mark messages read/unread, reply inside a single controlled thread, or permanently delete any message from their inbox (atomic cleanup from both <code>messages</code> and <code>moderation_queue</code>).</li>
                <li>Anonymous sender identifiers are redacted from recipient views (<code>[anonymous]</code>).</li>
            </ul>

            <h2>4. Do&apos;s and Don&apos;ts</h2>
            <h3>Do&apos;s</h3>
            <ul>
                <li>Keep feedback respectful and specific; automated checks are less likely to flag constructive wording.</li>
                <li>Delete harmful messages promptly and email us for repeat harassment patterns.</li>
            </ul>
            <h3>Don&apos;ts</h3>
            <ul>
                <li>Do not deliberately obfuscate slurs, threats, or spam to evade keyword filters.</li>
                <li>Do not submit false or retaliatory moderation reports.</li>
            </ul>

            <h2>5. Limitations &amp; Appeals</h2>
            <p>
                Automated filters cannot guarantee 100% accuracy in every language or context. DareToSend does not pre-screen every single benign submission manually before delivery. If you believe your account was restricted in error or need urgent safety assistance, contact <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>.
            </p>
        </>
    );
}
