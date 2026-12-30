/**
 * Edge-safe Firestore REST API client for Cloudflare Workers (workerd).
 *
 * Uses native fetch() + Web Crypto (crypto.subtle RSASSA-PKCS1-v1_5 SHA-256)
 * to mint short-lived Google OAuth2 access tokens from service-account env vars.
 * Zero dependency on firebase-admin/firestore or protobufjs (no new Function()).
 */

export interface RestTimestamp {
    seconds: number;
    nanoseconds: number;
    toDate(): Date;
    toMillis(): number;
    toJSON(): string;
}

function makeTimestamp(iso: string): RestTimestamp {
    const ms = Date.parse(iso);
    const safeMs = Number.isNaN(ms) ? Date.now() : ms;
    const seconds = Math.floor(safeMs / 1000);
    const nanoseconds = (safeMs % 1000) * 1_000_000;
    return {
        seconds,
        nanoseconds,
        toDate: () => new Date(safeMs),
        toMillis: () => safeMs,
        toJSON: () => new Date(safeMs).toISOString(),
    };
}

// ---------------------------------------------------------------------------
// FieldValue sentinels (drop-in replacement for firebase-admin/firestore)
// ---------------------------------------------------------------------------

const SENTINEL_SERVER_TIMESTAMP = "__dts_server_timestamp__";
const SENTINEL_DELETE = "__dts_delete__";

interface IncrementSentinel {
    __dts_increment: number;
}

export const FieldValue = {
    serverTimestamp: () => SENTINEL_SERVER_TIMESTAMP as unknown as Date,
    increment: (n: number) => ({ __dts_increment: n }) as unknown as number,
    delete: () => SENTINEL_DELETE as unknown,
};

function isIncrementSentinel(v: unknown): v is IncrementSentinel {
    return (
        typeof v === "object" &&
        v !== null &&
        "__dts_increment" in v &&
        typeof (v as IncrementSentinel).__dts_increment === "number"
    );
}

// ---------------------------------------------------------------------------
// Web Crypto Service-Account OAuth2 Token Minting & Caching
// ---------------------------------------------------------------------------

interface CachedToken {
    accessToken: string;
    expiresAtMs: number;
    projectId: string;
}

let cachedToken: CachedToken | null = null;
let inflightTokenPromise: Promise<{ accessToken: string; projectId: string }> | null = null;

function base64UrlEncodeBytes(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlEncodeString(input: string): string {
    return base64UrlEncodeBytes(new TextEncoder().encode(input));
}

function stripWrappingQuotes(value: string | undefined): string {
    if (!value) return "";
    let v = value.trim();
    if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
    ) {
        v = v.slice(1, -1);
    }
    return v.trim();
}

function base64ToDerBytes(cleanBase64: string): Uint8Array {
    const binary = atob(cleanBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function getServiceAccountEnv(): {
    projectId: string;
    clientEmail: string;
    jwk?: JsonWebKey;
    derBytes?: Uint8Array;
    keySource: "jwk" | "b64" | "pem";
    cleanLen: number;
} {
    const projectId = stripWrappingQuotes(process.env.FIREBASE_PROJECT_ID);
    const clientEmail = stripWrappingQuotes(process.env.FIREBASE_CLIENT_EMAIL);
    const rawJwk = stripWrappingQuotes(process.env.FIREBASE_PRIVATE_KEY_JWK);
    const rawB64 = stripWrappingQuotes(process.env.FIREBASE_PRIVATE_KEY_B64);

    if (!projectId || !clientEmail) {
        throw new Error(
            "Missing Firebase Admin SDK environment variables. " +
                "Ensure FIREBASE_PROJECT_ID and FIREBASE_CLIENT_EMAIL are set."
        );
    }

    if (rawJwk) {
        const jwk = JSON.parse(rawJwk) as JsonWebKey;
        return {
            projectId,
            clientEmail,
            jwk,
            keySource: "jwk",
            cleanLen: rawJwk.length,
        };
    }

    if (rawB64) {
        const clean = rawB64.replace(/\s+/g, "");
        return {
            projectId,
            clientEmail,
            derBytes: base64ToDerBytes(clean),
            keySource: "b64",
            cleanLen: clean.length,
        };
    }

    const rawPem = stripWrappingQuotes(process.env.FIREBASE_PRIVATE_KEY)
        .replace(/\\\\n/g, "\n")
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "")
        .trim();

    if (!rawPem) {
        throw new Error(
            "Missing Firebase Admin SDK environment variables. " +
                "Ensure FIREBASE_PRIVATE_KEY_JWK, FIREBASE_PRIVATE_KEY_B64, or FIREBASE_PRIVATE_KEY is set."
        );
    }

    const clean = rawPem
        .replace(/-----BEGIN [A-Z0-9 ]+-----/g, "")
        .replace(/-----END [A-Z0-9 ]+-----/g, "")
        .replace(/[^A-Za-z0-9+/=]/g, "");

    return {
        projectId,
        clientEmail,
        derBytes: base64ToDerBytes(clean),
        keySource: "pem",
        cleanLen: clean.length,
    };
}

async function mintAccessToken(): Promise<{ accessToken: string; projectId: string }> {
    const { projectId, clientEmail, jwk, derBytes, keySource, cleanLen } = getServiceAccountEnv();

    const nowSec = Math.floor(Date.now() / 1000);
    const header = base64UrlEncodeString(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const payload = base64UrlEncodeString(
        JSON.stringify({
            iss: clientEmail,
            sub: clientEmail,
            aud: "https://oauth2.googleapis.com/token",
            scope: "https://www.googleapis.com/auth/cloud-platform",
            iat: nowSec,
            exp: nowSec + 3600,
        })
    );

    const unsignedJwt = `${header}.${payload}`;
    let cryptoKey: CryptoKey;
    try {
        if (jwk) {
            cryptoKey = await crypto.subtle.importKey(
                "jwk",
                jwk,
                { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
                false,
                ["sign"]
            );
        } else {
            const bytes = derBytes!;
            const sliced = bytes.buffer.slice(
                bytes.byteOffset,
                bytes.byteOffset + bytes.byteLength
            ) as ArrayBuffer;
            cryptoKey = await crypto.subtle.importKey(
                "pkcs8",
                sliced,
                { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
                false,
                ["sign"]
            );
        }
    } catch (err) {
        const bytes = derBytes ?? new Uint8Array();
        const headHex4 = Array.from(bytes.slice(0, 4))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join(" ");
        console.error("[rest.ts] importKey failed:", {
            source: keySource,
            cleanLen,
            derLen: bytes.length,
            headHex4,
        });
        throw err;
    }

    const signature = await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        cryptoKey,
        new TextEncoder().encode(unsignedJwt)
    );

    const signedJwt = `${unsignedJwt}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
            assertion: signedJwt,
        }).toString(),
    });

    if (!tokenRes.ok) {
        const text = await tokenRes.text().catch(() => "");
        throw new Error(`Failed to mint Google OAuth2 token (${tokenRes.status}): ${text}`);
    }

    const tokenJson = (await tokenRes.json()) as {
        access_token: string;
        expires_in?: number;
    };

    const expiresInMs = ((tokenJson.expires_in ?? 3600) - 60) * 1000;
    cachedToken = {
        accessToken: tokenJson.access_token,
        expiresAtMs: Date.now() + expiresInMs,
        projectId,
    };

    return { accessToken: cachedToken.accessToken, projectId };
}

export async function getAccessToken(): Promise<{ accessToken: string; projectId: string }> {
    if (cachedToken && Date.now() < cachedToken.expiresAtMs) {
        return { accessToken: cachedToken.accessToken, projectId: cachedToken.projectId };
    }
    if (!inflightTokenPromise) {
        inflightTokenPromise = mintAccessToken().finally(() => {
            inflightTokenPromise = null;
        });
    }
    return inflightTokenPromise;
}

export async function getGoogleOAuthAccessToken(): Promise<{ access_token: string; expires_in: number }> {
    const { accessToken } = await getAccessToken();
    const remainingSec = cachedToken
        ? Math.max(60, Math.floor((cachedToken.expiresAtMs - Date.now()) / 1000))
        : 3540;
    return { access_token: accessToken, expires_in: remainingSec };
}

// ---------------------------------------------------------------------------
// Firestore Value Encoding / Decoding
// ---------------------------------------------------------------------------

type FirestoreRestValue = Record<string, unknown>;

export interface FirestoreRestDocument {
    name: string;
    fields?: Record<string, FirestoreRestValue>;
    createTime?: string;
    updateTime?: string;
}

function encodeValue(value: unknown): FirestoreRestValue {
    if (value === null || value === undefined) {
        return { nullValue: null };
    }
    if (value === SENTINEL_SERVER_TIMESTAMP) {
        return { timestampValue: new Date().toISOString() };
    }
    if (value instanceof Date) {
        return { timestampValue: value.toISOString() };
    }
    if (typeof value === "object" && typeof (value as RestTimestamp).toDate === "function") {
        return { timestampValue: (value as RestTimestamp).toDate().toISOString() };
    }
    if (typeof value === "boolean") {
        return { booleanValue: value };
    }
    if (typeof value === "number") {
        if (Number.isInteger(value)) {
            return { integerValue: String(value) };
        }
        return { doubleValue: value };
    }
    if (typeof value === "string") {
        return { stringValue: value };
    }
    if (Array.isArray(value)) {
        return { values: value.map(encodeValue) };
    }
    if (typeof value === "object") {
        return { mapValue: { fields: encodeFields(value as Record<string, unknown>) } };
    }
    return { stringValue: String(value) };
}

function encodeFields(data: Record<string, unknown>): Record<string, FirestoreRestValue> {
    const out: Record<string, FirestoreRestValue> = {};
    for (const [k, v] of Object.entries(data)) {
        if (v === undefined || v === SENTINEL_DELETE || isIncrementSentinel(v)) continue;
        out[k] = encodeValue(v);
    }
    return out;
}

function decodeValue(val: FirestoreRestValue): unknown {
    if ("nullValue" in val) return null;
    if ("booleanValue" in val) return Boolean(val.booleanValue);
    if ("integerValue" in val) return Number(val.integerValue);
    if ("doubleValue" in val) return Number(val.doubleValue);
    if ("stringValue" in val) return String(val.stringValue);
    if ("timestampValue" in val) return makeTimestamp(String(val.timestampValue));
    if ("referenceValue" in val) return String(val.referenceValue);
    if ("arrayValue" in val) {
        const arr = val.arrayValue as { values?: FirestoreRestValue[] };
        return (arr?.values ?? []).map(decodeValue);
    }
    if ("mapValue" in val) {
        const map = val.mapValue as { fields?: Record<string, FirestoreRestValue> };
        return decodeFields(map?.fields);
    }
    return null;
}

export function decodeFields(
    fields?: Record<string, FirestoreRestValue>
): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    if (!fields) return out;
    for (const [k, v] of Object.entries(fields)) {
        out[k] = decodeValue(v);
    }
    return out;
}

function docIdFromName(name: string): string {
    const idx = name.lastIndexOf("/");
    return idx >= 0 ? name.slice(idx + 1) : name;
}

function baseDocsUrl(projectId: string): string {
    return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
}

function encodePath(path: string): string {
    return path
        .split("/")
        .filter(Boolean)
        .map((seg) => encodeURIComponent(seg))
        .join("/");
}

// ---------------------------------------------------------------------------
// High-Level REST Helpers
// ---------------------------------------------------------------------------

export async function getDocument(
    collectionPath: string,
    docId: string
): Promise<Record<string, unknown> | null> {
    const { accessToken, projectId } = await getAccessToken();
    const url = `${baseDocsUrl(projectId)}/${encodePath(collectionPath)}/${encodeURIComponent(docId)}`;

    const res = await fetch(url, {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (res.status === 404) return null;
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Firestore REST getDocument failed (${res.status}): ${text}`);
    }

    const json = (await res.json()) as FirestoreRestDocument;
    return decodeFields(json.fields);
}

export async function createDocument(
    collectionPath: string,
    data: Record<string, unknown>,
    docId?: string
): Promise<{ id: string; data: Record<string, unknown> }> {
    const { accessToken, projectId } = await getAccessToken();
    const qs = docId ? `?documentId=${encodeURIComponent(docId)}` : "";
    const url = `${baseDocsUrl(projectId)}/${encodePath(collectionPath)}${qs}`;

    const res = await fetch(url, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: encodeFields(data) }),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Firestore REST createDocument failed (${res.status}): ${text}`);
    }

    const json = (await res.json()) as FirestoreRestDocument;
    return {
        id: docIdFromName(json.name),
        data: decodeFields(json.fields),
    };
}

export async function setDocument(
    collectionPath: string,
    docId: string,
    data: Record<string, unknown>,
    merge = false
): Promise<void> {
    const { accessToken, projectId } = await getAccessToken();
    const docName = `projects/${projectId}/databases/(default)/documents/${encodePath(collectionPath)}/${encodeURIComponent(docId)}`;

    const hasTransforms = Object.values(data).some(
        (v) => v === SENTINEL_SERVER_TIMESTAMP || isIncrementSentinel(v)
    );

    if (hasTransforms || !merge) {
        const updateFields: Record<string, unknown> = {};
        const updateMaskPaths: string[] = [];
        const fieldTransforms: Array<Record<string, unknown>> = [];

        for (const [k, v] of Object.entries(data)) {
            if (v === undefined) continue;
            if (v === SENTINEL_DELETE) {
                if (merge) updateMaskPaths.push(k);
                continue;
            }
            if (v === SENTINEL_SERVER_TIMESTAMP) {
                fieldTransforms.push({ fieldPath: k, setToServerValue: "REQUEST_TIME" });
                continue;
            }
            if (isIncrementSentinel(v)) {
                fieldTransforms.push({
                    fieldPath: k,
                    increment: Number.isInteger(v.__dts_increment)
                        ? { integerValue: String(v.__dts_increment) }
                        : { doubleValue: v.__dts_increment },
                });
                continue;
            }
            updateFields[k] = v;
            updateMaskPaths.push(k);
        }

        const commitUrl = `${baseDocsUrl(projectId)}:commit`;
        const writes: Array<Record<string, unknown>> = [];

        if (Object.keys(updateFields).length > 0 || !merge) {
            const write: Record<string, unknown> = {
                update: {
                    name: docName,
                    fields: encodeFields(updateFields),
                },
            };
            if (merge) {
                write.updateMask = { fieldPaths: updateMaskPaths };
            }
            writes.push(write);
        }

        if (fieldTransforms.length > 0) {
            writes.push({
                transform: {
                    document: docName,
                    fieldTransforms,
                },
            });
        }

        if (writes.length === 0) return;

        const res = await fetch(commitUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ writes }),
        });

        if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(`Firestore REST commit failed (${res.status}): ${text}`);
        }
        return;
    }

    // Simple merge PATCH without transforms
    const maskParams = Object.keys(data)
        .filter((k) => data[k] !== undefined)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join("&");
    const url = `${baseDocsUrl(projectId)}/${encodePath(collectionPath)}/${encodeURIComponent(docId)}${maskParams ? `?${maskParams}` : ""}`;

    const res = await fetch(url, {
        method: "PATCH",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: encodeFields(data) }),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Firestore REST setDocument failed (${res.status}): ${text}`);
    }
}

export async function updateDocument(
    collectionPath: string,
    docId: string,
    data: Record<string, unknown>
): Promise<void> {
    return setDocument(collectionPath, docId, data, true);
}

export async function deleteDocument(collectionPath: string, docId: string): Promise<void> {
    const { accessToken, projectId } = await getAccessToken();
    const url = `${baseDocsUrl(projectId)}/${encodePath(collectionPath)}/${encodeURIComponent(docId)}`;

    const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (res.status === 404) return;
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Firestore REST deleteDocument failed (${res.status}): ${text}`);
    }
}

export interface QueryFilter {
    field: string;
    op: string;
    value: unknown;
}

export interface QueryOrder {
    field: string;
    direction?: "asc" | "desc";
}

const OP_MAP: Record<string, string> = {
    "==": "EQUAL",
    "!=": "NOT_EQUAL",
    "<": "LESS_THAN",
    "<=": "LESS_THAN_OR_EQUAL",
    ">": "GREATER_THAN",
    ">=": "GREATER_THAN_OR_EQUAL",
    "array-contains": "ARRAY_CONTAINS",
    in: "IN",
    "not-in": "NOT_IN",
};

export async function queryCollection(
    collectionPath: string,
    filters: QueryFilter[] = [],
    orders: QueryOrder[] = [],
    limitCount?: number
): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
    const { accessToken, projectId } = await getAccessToken();
    const parts = collectionPath.split("/").filter(Boolean);
    const collectionId = parts.pop()!;
    const parentSuffix = parts.length > 0 ? `/${parts.map(encodeURIComponent).join("/")}` : "";
    const url = `${baseDocsUrl(projectId)}${parentSuffix}:runQuery`;

    const structuredQuery: Record<string, unknown> = {
        from: [{ collectionId }],
    };

    if (filters.length === 1) {
        const f = filters[0];
        structuredQuery.where = {
            fieldFilter: {
                field: { fieldPath: f.field },
                op: OP_MAP[f.op] || f.op,
                value: encodeValue(f.value),
            },
        };
    } else if (filters.length > 1) {
        structuredQuery.where = {
            compositeFilter: {
                op: "AND",
                filters: filters.map((f) => ({
                    fieldFilter: {
                        field: { fieldPath: f.field },
                        op: OP_MAP[f.op] || f.op,
                        value: encodeValue(f.value),
                    },
                })),
            },
        };
    }

    if (orders.length > 0) {
        structuredQuery.orderBy = orders.map((o) => ({
            field: { fieldPath: o.field },
            direction: o.direction === "desc" ? "DESCENDING" : "ASCENDING",
        }));
    }

    if (typeof limitCount === "number") {
        structuredQuery.limit = limitCount;
    }

    const res = await fetch(url, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ structuredQuery }),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Firestore REST queryCollection failed (${res.status}): ${text}`);
    }

    const rows = (await res.json()) as Array<{ document?: FirestoreRestDocument }>;
    return rows
        .filter((r) => !!r.document)
        .map((r) => ({
            id: docIdFromName(r.document!.name),
            data: decodeFields(r.document!.fields),
        }));
}
