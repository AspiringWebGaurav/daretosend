import { type NextRequest } from "next/server";
import { getSessionUser } from "@/domains/auth/getSessionUser";
import { sendMessage } from "@/domains/messages/sendMessage";
import { ok, err, unauthorized, tooManyRequests, serviceUnavailable } from "@/lib/apiResponse";
import { checkBotRequest } from "@/lib/security/botGuard";
import { adminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/constants";
import type { IdentityMode } from "@/types/message";

/**
 * POST /api/messages/send
 * Full send pipeline: auth → bot guard → moderation → rate limit → instant delivery.
 * Requires authenticated session (main or isolated feedback context via x-auth-context).
 */
export async function POST(req: NextRequest) {
    let body: Record<string, unknown>;
    try {
        body = await req.json();
    } catch {
        return err("Invalid JSON body", 400);
    }

    const { receiverUsername, content, identityMode, displayName, website } = body;

    // Cheap zero-DB bot / honeypot / cross-origin check BEFORE auth & Firestore reads
    const botCheck = checkBotRequest(req, website);
    if (!botCheck.allowed) {
        if (botCheck.silentDrop) {
            return ok({ delivered: true });
        }
        return err("Request blocked by security policy", 403);
    }

    const user = await getSessionUser();
    const isAnonymousMode = identityMode === "anonymous";

    // Strict policy: Incognito sends NEVER require login (protected by CF Managed Challenge + botGuard).
    // Named sends require an authenticated session so sender identity is verified.
    if (!isAnonymousMode && !user) {
        return unauthorized();
    }
    const senderId = user?.uid ?? "anonymous_visitor";

    try {
        const normalizedUsername =
            typeof receiverUsername === "string" ? receiverUsername.trim().toLowerCase() : "";
        let receiverId = typeof body.receiverId === "string" ? body.receiverId : "";

        // Resolve receiverId from normalized lowercase receiverUsername if not provided
        if (!receiverId && normalizedUsername) {
            const usernameSnap = await adminDb
                .collection(COLLECTIONS.USERNAMES)
                .doc(normalizedUsername)
                .get();
            if (usernameSnap.exists) {
                receiverId = usernameSnap.data()?.uid ?? "";
            }
        }

        if (!receiverId || !content || !identityMode) {
            return err("receiverId, content, and identityMode are required", 400);
        }

        if (typeof identityMode !== "string" || !["anonymous", "username", "custom"].includes(identityMode)) {
            return err("Invalid identityMode", 400);
        }

        if (typeof content !== "string" || content.trim().length === 0) {
            return err("content cannot be empty", 400);
        }

        if (content.length > 1000) {
            return err("Message too long (max 1000 chars)", 400);
        }

        const result = await sendMessage({
            senderId,
            receiverId,
            receiverUsername: normalizedUsername,
            content: content.trim(),
            identityMode: identityMode as IdentityMode,
            displayName: typeof displayName === "string" ? displayName : null,
        });

        if (result.outcome === "shadow_dropped") {
            // Silent 200 — sender thinks it succeeded
            return ok({ delivered: true });
        }

        if (result.outcome === "rejected") {
            if (result.reason === "rate_limit") return tooManyRequests();
            if (result.reason === "maintenance") return serviceUnavailable();
            return err(`Message rejected: ${result.reason}`, 422);
        }

        return ok({ delivered: true, messageId: result.messageId, warning: result.warning ?? null, quota: result.quota ?? null }, 201);
    } catch (error) {
        console.error("SEND MESSAGE ERROR:", error);
        return err("Failed to send message", 500);
    }
}
