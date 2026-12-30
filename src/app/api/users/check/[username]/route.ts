import { adminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/constants";
import { ok } from "@/lib/apiResponse";
import { type NextRequest } from "next/server";

/**
 * GET /api/users/check/[username]
 * Checks if a username exists. Public endpoint (no auth required).
 * Used by the public profile page to validate usernames before rendering.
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

    const snap = await adminDb
        .collection(COLLECTIONS.USERNAMES)
        .doc(normalized)
        .get();

    if (!snap.exists) {
        return new Response(JSON.stringify({ success: false, error: "Not found" }), {
            status: 404,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
            },
        });
    }

    const uid = snap.data()?.uid;
    let displayName = null;

    if (uid) {
        const userSnap = await adminDb.collection(COLLECTIONS.USERS).doc(uid).get();
        if (userSnap.exists) {
            displayName = userSnap.data()?.displayName || null;
        }
    }

    return ok(
        {
            exists: true,
            username: normalized,
            displayName,
            uid: uid || null,
        },
        200,
        {
            headers: {
                "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
            },
        }
    );
}
