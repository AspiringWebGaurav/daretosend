import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'License | DareToSend',
    description: 'DareToSend Community License v1.0 — Source-Available Non-Commercial License.',
};

export default function LicensePage() {
    return (
        <>
            <h1>DareToSend Community License v1.0</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Source-Available Commercial License &bull; Copyright &copy; 2026 Gaurav Patil &bull; Licensing: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Ownership</h2>
            <p>
                Copyright &copy; 2026 <strong>Gaurav Patil (DareToSend)</strong>. All commercial rights reserved. The DareToSend source code, architecture, branding, and visual identity remain the intellectual property of the copyright holder.
            </p>

            <h2>2. Permitted Uses (Do&apos;s)</h2>
            <ul>
                <li><strong>Personal &amp; Internal Self-Hosting:</strong> You may inspect, run, and self-host the Software for personal, educational, or internal non-commercial use.</li>
                <li><strong>Public Forks &amp; Contributions:</strong> You may create public forks for learning, experimentation, or submitting improvements, provided original copyright and license notices remain intact.</li>
                <li><strong>Attribution:</strong> Keep the DareToSend credit and license file intact in any permitted copy or fork.</li>
            </ul>

            <h2>3. Prohibited Uses (Don&apos;ts)</h2>
            <ul>
                <li><strong>No Reselling:</strong> Selling, sublicensing, or distributing the Software (or modified versions) for money is strictly prohibited.</li>
                <li><strong>No Commercial SaaS:</strong> Operating the Software as a hosted commercial SaaS product for third parties without a written commercial license is prohibited.</li>
                <li><strong>No Rebranding Removal:</strong> Removing, obscuring, or altering copyright notices, license terms, or author attribution is prohibited.</li>
                <li><strong>No Unauthorized Commercial Monetization:</strong> Monetizing access, subscriptions, ads, or paid add-ons built directly on this Software requires prior written approval from Gaurav Patil.</li>
            </ul>

            <h2>4. Disclaimer &amp; Cost Responsibility</h2>
            <ul>
                <li><strong>Cost Responsibility:</strong> The Licensor is not responsible for any Cloudflare, Firebase, Firestore, domain, or other hosting/cloud expenses incurred by your own deployment.</li>
                <li><strong>No Warranty:</strong> The Software is provided &ldquo;AS IS&rdquo; without warranties of any kind. See <Link href="/legal/disclaimer">Disclaimer of Liability</Link>.</li>
            </ul>

            <h2>5. Commercial Licensing Inquiries</h2>
            <p>
                To request a commercial license, enterprise deployment agreement, or white-label permission, contact:<br />
                <strong>Gaurav Patil (DareToSend)</strong> &mdash; <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>
        </>
    );
}
