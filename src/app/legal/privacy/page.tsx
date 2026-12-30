import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Privacy Policy | DareToSend',
    description: 'How DareToSend (daretosend.eu.cc) collects, processes, protects, and deletes your data.',
};

export default function PrivacyPage() {
    return (
        <>
            <h1>Privacy Policy</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Data Controller: Gaurav Patil &bull; Support: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Overview</h2>
            <p>
                This Privacy Policy explains how <strong>DareToSend</strong> (<a href="https://daretosend.eu.cc">daretosend.eu.cc</a>), operated by <strong>Gaurav Patil</strong>, collects, uses, stores, and protects information when you visit the website, send anonymous or named messages, or sign in to manage your inbox.
            </p>

            <h2>2. Information We Collect</h2>
            <ul>
                <li><strong>Google Account Data (Registered &amp; Named Users):</strong> When you sign in via Firebase Google Sign-In, we receive your Firebase UID, email address, display name, and profile photo URL.</li>
                <li><strong>Profile &amp; Username Data:</strong> Your chosen lowercase username, immutable claimed link URL, account role, moderation status, unread count, and daily send counter metadata (<code>dailySendCount</code>, <code>dailyResetDate</code>).</li>
                <li><strong>Message Content:</strong> The text you submit (up to 1,000 characters), identity mode (<code>anonymous</code> or <code>username</code>), moderation outcome, timestamps, read state, and any thread replies.</li>
                <li><strong>Incognito Submissions:</strong> When an unauthenticated visitor sends a message in Incognito mode, no email or Google account is collected; the record stores <code>senderId: &quot;anonymous_visitor&quot;</code>. For signed-in users sending in Incognito mode, your UID is stored internally for abuse prevention and daily quota enforcement, and is redacted from the recipient view (<code>[anonymous]</code>).</li>
                <li><strong>Edge &amp; Security Metadata:</strong> Requests pass through <strong>Cloudflare</strong>, which processes IP addresses (<code>cf-connecting-ip</code>), User-Agent headers, Origin headers, and security clearance cookies (<code>cf_clearance</code>) to defend against bots and DDoS traffic.</li>
                <li><strong>Local Browser Storage:</strong> To improve UX, your browser locally stores temporary message drafts (<code>daretosend_draft_[username]</code>), the 15-second post-send cooldown timestamp (<code>dts_cooldown_[username]</code>), and lightweight session cache flags.</li>
            </ul>

            <h2>3. Cookies &amp; Session Isolation</h2>
            <ul>
                <li><strong>Main Session Cookie (<code>session</code>):</strong> HTTP-only, <code>SameSite=Lax</code>, <code>Secure</code> in production (5-day expiry) used for <code>/dashboard</code> and <code>/admin</code>.</li>
                <li><strong>Isolated Feedback Session Cookie (<code>feedback_session</code>):</strong> Separate HTTP-only cookie used strictly on public <code>/[username]</code> pages so signing in to send feedback never overwrites a host&apos;s main dashboard session.</li>
                <li><strong>Cloudflare Security Cookies (<code>cf_clearance</code>):</strong> Issued by Cloudflare after passing Managed Challenge to keep subsequent browsing fast.</li>
                <li>We do <strong>not</strong> sell your personal data or run third-party advertising trackers.</li>
            </ul>

            <h2>4. How We Use Information</h2>
            <ul>
                <li>To deliver feedback messages and thread replies between senders and recipients.</li>
                <li>To authenticate accounts, enforce role-based access control, and sync Firebase custom claims.</li>
                <li>To run automated moderation, prevent spam/abuse, enforce daily send limits, and maintain immutable admin audit logs.</li>
                <li>To respond to support inquiries, takedown notices, and legal obligations.</li>
            </ul>

            <h2>5. Infrastructure &amp; Subprocessors</h2>
            <p>We rely on trusted enterprise cloud providers to operate DareToSend:</p>
            <ul>
                <li><strong>Cloudflare, Inc.</strong> &mdash; Edge hosting (Cloudflare Workers), DNS, TLS, Managed Challenge bot defense, and edge caching.</li>
                <li><strong>Google Firebase / Cloud Firestore</strong> &mdash; Authentication (Google Sign-In), database storage, and server-side Admin SDK verification.</li>
            </ul>

            <h2>6. Do&apos;s and Don&apos;ts for Protecting Your Privacy</h2>
            <h3>Do&apos;s</h3>
            <ul>
                <li>Avoid sharing sensitive personal information (passwords, addresses, phone numbers, financial details) inside anonymous messages.</li>
                <li>Use the Logout button on shared devices to clear HTTP-only session cookies.</li>
                <li>Email <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a> to request account or message deletion.</li>
            </ul>
            <h3>Don&apos;ts</h3>
            <ul>
                <li>Do not post another person&apos;s private personal data (doxxing) in any message.</li>
                <li>Do not assume absolute invincibility against law-enforcement orders if you submit illegal threats or criminal content.</li>
            </ul>

            <h2>7. Legal Disclosure &amp; Safety</h2>
            <p>
                While DareToSend protects sender anonymity from recipients, we reserve the right to cooperate with valid legal processes, court orders, or imminent-harm investigations where required by applicable law.
            </p>

            <h2>8. Your Rights &amp; Data Requests</h2>
            <p>
                Depending on your location (including GDPR, CCPA, and India DPDP Act rights), you may request access to, correction of, or deletion of your account and associated data. Receivers may also permanently delete individual inbox messages at any time from the dashboard. To submit a privacy request, email <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a> from the Google account email linked to your profile.
            </p>

            <h2>9. Children&apos;s Privacy</h2>
            <p>
                DareToSend is not directed to children under 13. If you believe a child under 13 has provided personal data, contact <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a> and we will promptly remove it.
            </p>

            <h2>10. Contact</h2>
            <p>
                For privacy questions or data deletion requests, contact:<br />
                <strong>Gaurav Patil (DareToSend)</strong> &mdash; <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>
        </>
    );
}
