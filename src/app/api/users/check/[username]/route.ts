import { getDocument } from "@/lib/firebase/rest";
import { COLLECTIONS } from "@/lib/constants";
import { ok } from "@/lib/apiResponse";
import { type NextRequest } from "next/server";

/**
 * GET /api/users/check/[username]
 * Checks if a username exists. Public endpoint (no auth required).
 * Uses the edge-safe Firestore REST client (zero firebase-admin / protobufjs).
 */
export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ username: string }> }
) {
    const { username } = await params;
    const normalized = (username || "").trim().toLowerCase();

    // Zero-DB guard: reject invalid usernames / bot probes before touching Firestore
    if (!normalized || !/^[a-z0-9_.-]{3,30}$/.test(normalized) || normalized.includes("..")) {
        return new Response(JSON.stringify({ success: false, error: "Not found" }), {
            status: 404,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
            },
        });
    }

    try {
        const usernameDoc = await getDocument(COLLECTIONS.USERNAMES, normalized);

        if (!usernameDoc) {
            return new Response(JSON.stringify({ success: false, error: "Not found" }), {
                status: 404,
                headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
                },
            });
        }

        const uid = typeof usernameDoc.uid === "string" ? usernameDoc.uid : null;
        let displayName: string | null = null;

        if (uid) {
            const userDoc = await getDocument(COLLECTIONS.USERS, uid);
            if (userDoc && typeof userDoc.displayName === "string") {
                displayName = userDoc.displayName;
            }
        }

        return ok(
            {
                exists: true,
                username: normalized,
                displayName,
                uid,
            },
            200,
            {
                headers: {
                    "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
                },
            }
        );
    } catch (err) {
        console.error("[/api/users/check] Failed:", err instanceof Error ? err.message : String(err));
        return new Response(JSON.stringify({ error: "Internal Server Error" }), {
            status: 500,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
            },
        });
    }
}
