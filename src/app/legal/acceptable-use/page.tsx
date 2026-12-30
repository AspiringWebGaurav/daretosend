import React from 'react';
import Link from 'next/link';

export const metadata = {
    title: 'Acceptable Use Policy | DareToSend',
    description: 'Clear rules, Do’s and Don’ts, and prohibited conduct for DareToSend (daretosend.eu.cc).',
};

export default function AcceptableUsePage() {
    return (
        <>
            <h1>Acceptable Use Policy</h1>
            <p className="text-sm text-muted-foreground mb-8">
                Last Updated: December 2026 &bull; Operator: Gaurav Patil &bull; Report Abuse: <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>
            </p>

            <h2>1. Purpose</h2>
            <p>
                DareToSend is built for honest, constructive, and safe conversations. This Acceptable Use Policy (&ldquo;AUP&rdquo;) defines acceptable behavior and strictly prohibited content for every visitor and account holder using <a href="https://daretosend.eu.cc">daretosend.eu.cc</a>. It forms part of our <Link href="/legal/terms">Terms of Service</Link>.
            </p>

            <h2>2. Do&apos;s (Encouraged Use)</h2>
            <ul>
                <li>Share honest, thoughtful, and actionable feedback with creators, teams, or friends.</li>
                <li>Respect recipients&apos; boundaries and keep criticism focused on ideas or work rather than personal attacks.</li>
                <li>Use <strong>Named</strong> mode when you want to build direct accountability or ongoing conversation.</li>
                <li>Respect the 15-second cooldown timer and daily rate limits designed to keep the platform fast for everyone.</li>
                <li>Report severe abuse, credible threats, or illegal content immediately to <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>.</li>
            </ul>

            <h2>3. Don&apos;ts (Strictly Prohibited)</h2>
            <ul>
                <li><strong>Harassment, Bullying &amp; Threats:</strong> Insults, intimidation, stalking, doxxing, extortion, or threats of violence.</li>
                <li><strong>Hate Speech &amp; Discrimination:</strong> Content attacking individuals or groups based on race, ethnicity, religion, nationality, gender, sexual orientation, disability, or protected characteristics.</li>
                <li><strong>Self-Harm or Exploitation:</strong> Any content encouraging suicide/self-harm, CSAM/CSAE, or non-consensual sexual content.</li>
                <li><strong>Illegal Activity &amp; Fraud:</strong> Phishing links, malware, scams, impersonation, copyright infringement, or instructions for illegal acts.</li>
                <li><strong>Bot Abuse &amp; Scraping:</strong> Automated form submissions, credential stuffing, bulk username enumeration, curl/script flooding, or attempts to bypass Cloudflare Managed Challenge or honeypot traps.</li>
                <li><strong>System Interference:</strong> Attempting to evade rate limits, inject malicious payloads, exploit API routes, or artificially inflate unread/message counts.</li>
            </ul>

            <h2>4. Consequences of Violation</h2>
            <p>
                Depending on severity, violations may result in:
            </p>
            <ul>
                <li>Automatic soft moderation warnings or content rejection.</li>
                <li>Silent dropping of submissions via shadow-banning (to prevent spam escalation).</li>
                <li>Temporary account suspension or permanent ban (with Firebase token revocation).</li>
                <li>Immediate blocking at the Cloudflare edge network layer.</li>
                <li>Preservation and disclosure of relevant logs to law enforcement where legally required or in cases of imminent physical harm.</li>
            </ul>

            <h2>5. Reporting Violations</h2>
            <p>
                If you receive threatening, illegal, or severe abusive content, delete it from your inbox if desired and forward the timestamp and recipient username to <a href="mailto:hello@gauravpatil.site">hello@gauravpatil.site</a>.
            </p>
        </>
    );
}
