import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Terms of Service | DareToSend',
    description: 'Terms and conditions governing use of DareToSend (daretosend.eu.cc), operated by Gaurav Patil.',
};

export default function TermsPage() {
    return (
        <>
            <h1>Terms of Service</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Operator: Gaurav Patil &bull; Support: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Acceptance of Terms</h2>
            <p>
                By accessing or using <strong>DareToSend</strong> at <a href="https://daretosend.eu.cc">daretosend.eu.cc</a> (the &ldquo;Service&rdquo;), operated by <strong>Gaurav Patil</strong> (&ldquo;Operator,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;), you agree to be bound by these Terms of Service, our <Link href="/legal/privacy">Privacy Policy</Link>, our <Link href="/legal/acceptable-use">Acceptable Use Policy</Link>, and our <Link href="/legal/moderation-policy">Moderation Policy</Link>. If you do not agree, do not use the Service.
            </p>

            <h2>2. Eligibility</h2>
            <p>
                You must be at least <strong>13 years old</strong> (or the minimum digital consent age required in your jurisdiction) to use DareToSend. By creating an account or sending a message, you represent that you meet this requirement and have the legal capacity to accept these Terms.
            </p>

            <h2>3. Service Description &amp; Sending Modes</h2>
            <p>
                DareToSend enables account holders to claim a unique public link (<code>daretosend.eu.cc/[username]</code>) and receive feedback messages through two modes:
            </p>
            <ul>
                <li><strong>Incognito (Anonymous):</strong> Visitors may submit messages directly without signing in. While your identity is not displayed to the recipient, submissions are protected by Cloudflare Managed Challenge, automated bot guards, cooldown timers, and content moderation.</li>
                <li><strong>Named:</strong> Authenticated users sign in via Google Sign-In (isolated <code>feedbackAuth</code> session on public profile pages) so their name/account context is attached to the message.</li>
            </ul>

            <h2>4. Accounts, Usernames &amp; Immutability</h2>
            <ul>
                <li>Account creation and authentication are powered by <strong>Firebase Authentication (Google Sign-In)</strong>.</li>
                <li>Claimed usernames are unique, normalized to lowercase (3&ndash;20 characters: letters, numbers, underscores), and <strong>immutable once claimed</strong>.</li>
                <li>Reserved system identifiers (such as <code>admin</code>, <code>api</code>, <code>dashboard</code>, <code>legal</code>, and <code>login</code>) cannot be registered.</li>
                <li>You are responsible for all activity occurring under your account and for maintaining the security of your linked Google account.</li>
            </ul>

            <h2>5. Do&apos;s and Don&apos;ts</h2>
            <h3>Do&apos;s</h3>
            <ul>
                <li>Use DareToSend for honest, constructive, and respectful feedback.</li>
                <li>Keep messages under the 1,000-character limit and respect the 15-second cooldown and daily send limits.</li>
                <li>Delete unwanted messages from your inbox and report serious abuse to <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>.</li>
                <li>Review all policies before sharing your public profile link on social media platforms.</li>
            </ul>
            <h3>Don&apos;ts</h3>
            <ul>
                <li>Do not send harassment, threats, hate speech, defamation, bullying, doxxing, sexually explicit abuse, or self-harm encouragement.</li>
                <li>Do not attempt to bypass Cloudflare Managed Challenge, honeypot fields, cooldown timers, or daily rate limits using bots, scripts, curl, scrapers, or automated tools.</li>
                <li>Do not impersonate another person, claim misleading handles, or attempt to send messages to your own profile to manipulate counters.</li>
                <li>Do not probe, scan, reverse-engineer, disrupt, or overload APIs or Firestore resources.</li>
            </ul>

            <h2>6. Rate Limits, Moderation &amp; Enforcement</h2>
            <p>
                To keep the Service stable and abuse-free, we enforce automated and administrative controls including Cloudflare edge security, request Origin/User-Agent checks, hidden honeypot traps, a 15-second client cooldown, daily UTC send limits, keyword filtering, optional AI review, shadow-banning, and manual moderation. We may suspend, restrict, or permanently ban any account or silently drop abusive submissions at any time without prior notice.
            </p>

            <h2>7. Intellectual Property</h2>
            <p>
                All DareToSend branding, source code, UI design, and original documentation are owned by <strong>Gaurav Patil</strong> and licensed under the <Link href="/legal/license">DareToSend Community License v1.0</Link>. You retain ownership of messages you author, while granting us a limited, non-exclusive license to store, moderate, display, and deliver them solely to operate the Service.
            </p>

            <h2>8. Disclaimer of Warranties</h2>
            <p>
                THE SERVICE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AVAILABILITY, OR NON-INFRINGEMENT. WE DO NOT GUARANTEE UNINTERRUPTED ACCESS OR THAT EVERY ABUSIVE MESSAGE WILL BE CAUGHT BEFORE DELIVERY. See our full <Link href="/legal/disclaimer">Disclaimer of Liability</Link>.
            </p>

            <h2>9. Limitation of Liability &amp; Indemnification</h2>
            <p>
                To the maximum extent permitted by applicable law, <strong>Gaurav Patil</strong> and DareToSend contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages, emotional distress caused by third-party user submissions, data loss, or service downtime arising from your use of the Service. You agree to indemnify and hold harmless the Operator from any claims, liabilities, damages, and expenses arising out of your content, violation of these Terms, or misuse of the Service.
            </p>

            <h2>10. Termination &amp; Changes</h2>
            <p>
                We may modify these Terms or discontinue any part of the Service at any time. Continued use after updates constitutes acceptance of the revised Terms. We may terminate or suspend accounts that breach these Terms or create legal/security risk.
            </p>

            <h2>11. Contact &amp; Legal Notices</h2>
            <p>
                For legal notices, abuse reports, takedown requests, or general support, contact:<br />
                <strong>Gaurav Patil (DareToSend)</strong> &mdash; <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>
        </>
    );
}
