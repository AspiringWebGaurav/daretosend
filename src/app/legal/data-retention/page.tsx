import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Data Retention Policy | DareToSend',
    description: 'How long DareToSend retains account data, messages, moderation queues, audit logs, and cookies.',
};

export default function DataRetentionPage() {
    return (
        <>
            <h1>Data Retention Policy</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Operator: Gaurav Patil &bull; Requests: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. General Principle</h2>
            <p>
                DareToSend retains data only for as long as necessary to operate the Service, protect users from abuse, maintain system integrity, and comply with legal obligations.
            </p>

            <h2>2. Retention Schedule</h2>
            <ul>
                <li><strong>Account Profiles &amp; Claimed Usernames:</strong> Retained while your account remains active. Claimed usernames remain reserved to prevent impersonation and link hijacking unless permanently deleted upon verified request.</li>
                <li><strong>Messages &amp; Thread Replies:</strong> Retained in Firestore until permanently deleted by the recipient from their inbox or removed by an administrator for policy violations. Deletion removes the message atomically from both <code>messages</code> and <code>moderation_queue</code>.</li>
                <li><strong>Daily Send Counters:</strong> Stored on the user record and lazily reset automatically every new UTC day (<code>00:00 UTC</code>).</li>
                <li><strong>Session Cookies:</strong> HTTP-only <code>session</code> and <code>feedback_session</code> cookies expire after <strong>5 days</strong> (or immediately on logout). Client-side idle session checks cap dashboard sessions at 12 hours.</li>
                <li><strong>Local Browser Storage:</strong> Drafts (<code>daretosend_draft_[username]</code>) are cleared upon send; cooldown timestamps (<code>dts_cooldown_[username]</code>) expire after <strong>15 seconds</strong>.</li>
                <li><strong>Moderation &amp; Audit Logs:</strong> Administrative moderation actions and security audit logs are retained for operational security, abuse pattern tracking, and legal compliance.</li>
                <li><strong>Cloudflare Edge Logs &amp; Cache:</strong> Public profile HTML cache entries expire per edge TTL (<code>s-maxage=120</code>); negative username lookup caches expire in <code>120s</code>.</li>
            </ul>

            <h2>3. Deletion Requests</h2>
            <p>
                You may delete individual inbox messages anytime inside your dashboard. To request permanent deletion of your entire account and associated personal data, email <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a> from the Google email address linked to your account. We aim to process verified deletion requests promptly, subject to any legally required retention.
            </p>
        </>
    );
}
