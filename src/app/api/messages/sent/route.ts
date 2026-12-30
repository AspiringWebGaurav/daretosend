import { getSessionUser } from "@/domains/auth/getSessionUser";
import { adminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/constants";
import { ok, err, unauthorized } from "@/lib/apiResponse";

/**
 * GET /api/messages/sent
 * Returns messages sent by the authenticated user, ordered by createdAt desc.
 */
export async function GET() {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    try {
        const snap = await adminDb
            .collection(COLLECTIONS.MESSAGES)
            .where("senderId", "==", user.uid)
            .orderBy("createdAt", "desc")
            .limit(100)
            .get();

        const messages = snap.docs.map((doc) => {
            const d = doc.data();
            return {
                id: doc.id,
                ...d,
                createdAt: d.createdAt?.toDate?.()?.toISOString() ?? d.createdAt ?? null,
                approvedAt: d.approvedAt?.toDate?.()?.toISOString() ?? d.approvedAt ?? null,
                readAt: d.readAt?.toDate?.()?.toISOString() ?? d.readAt ?? null,
            };
        });

        return ok(messages);
    } catch (error) {
        console.error("SENT MESSAGES ERROR:", error);
        return err("Failed to fetch sent messages", 500);
    }
}
