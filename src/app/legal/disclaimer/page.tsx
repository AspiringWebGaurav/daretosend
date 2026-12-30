import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Disclaimer | DareToSend',
    description: 'Limitation of liability, user-generated content notice, and warranty disclaimer for DareToSend.',
};

export default function DisclaimerPage() {
    return (
        <>
            <h1>Disclaimer of Liability</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Operator: Gaurav Patil &bull; Support: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. No Warranty (&ldquo;As Is&rdquo;)</h2>
            <p>
                <strong>DareToSend</strong> (<a href="https://daretosend.eu.cc">daretosend.eu.cc</a>) is provided strictly on an <strong>&ldquo;AS IS&rdquo;</strong> and <strong>&ldquo;AS AVAILABLE&rdquo;</strong> basis, without warranties of any kind, whether express, implied, or statutory &mdash; including, without limitation, implied warranties of merchantability, fitness for a particular purpose, accuracy, reliability, availability, or non-infringement.
            </p>

            <h2>2. User-Generated Content</h2>
            <p>
                Messages delivered through DareToSend are authored solely by independent third-party users and visitors, not by <strong>Gaurav Patil</strong> or DareToSend. Opinions, advice, or statements contained in messages do not reflect our views or endorsements. While we deploy automated filters, bot defenses, and moderation tools, we cannot guarantee that every harmful, offensive, or inaccurate message will be intercepted before delivery.
            </p>

            <h2>3. No Professional Advice</h2>
            <p>
                Nothing on DareToSend constitutes legal, medical, psychological, financial, or professional advice. If you are experiencing harassment, threats, or distress, please seek appropriate local support or contact law enforcement immediately.
            </p>

            <h2>4. Limitation of Liability</h2>
            <p>
                To the maximum extent permitted by applicable law, in no event shall <strong>Gaurav Patil</strong>, DareToSend, or its contributors be liable for any direct, indirect, incidental, special, exemplary, consequential, or punitive damages &mdash; including loss of data, reputation, revenue, goodwill, or emotional distress &mdash; arising out of or related to your access to, use of, or inability to use the Service, even if advised of the possibility of such damages.
            </p>

            <h2>5. Third-Party Services &amp; Links</h2>
            <p>
                DareToSend relies on third-party infrastructure providers (including <strong>Cloudflare</strong> and <strong>Google Firebase</strong>) and may be shared via external platforms (such as Instagram, WhatsApp, X/Twitter, and LinkedIn). We are not responsible for the availability, privacy practices, or outages of third-party services.
            </p>

            <h2>6. Modifications &amp; Contact</h2>
            <p>
                We reserve the right to update, suspend, or discontinue any feature of the Service at any time without prior notice. For legal questions or notices, contact <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>.
            </p>
        </>
    );
}
