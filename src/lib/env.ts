/**
 * Dynamic base URL detection — platform-agnostic (Cloudflare Workers & local dev).
 * Server-side: uses NEXT_PUBLIC_SITE_URL or falls back to localhost in dev.
 * Client-side: uses window.location.origin.
 */
export function getBaseUrl(): string {
    if (typeof window !== "undefined") {
        return window.location.origin;
    }
    return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export function getHost(): string {
    if (typeof window !== "undefined") {
        return window.location.host;
    }
    if (process.env.NEXT_PUBLIC_SITE_URL) {
        try {
            return new URL(process.env.NEXT_PUBLIC_SITE_URL).host;
        } catch {
            return process.env.NEXT_PUBLIC_SITE_URL.replace(/^https?:\/\//, "");
        }
    }
    return "daretosend.eu.cc";
}

/**
 * Type-safe required env var accessor. Throws at startup if missing.
 */
export function requireEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

export const isProd = process.env.NODE_ENV === "production";
export const isDev = process.env.NODE_ENV === "development";
