/**
 * Firebase Admin — server-only edge-safe exports for Cloudflare Workers.
 *
 * - `adminAuth`: lazy Proxy over `firebase-admin/auth` (no protobufjs).
 * - `adminDb`: edge-safe Firestore REST adapter backed by `src/lib/firebase/rest.ts`
 *   (fetch + Web Crypto OAuth2 JWT). ZERO `firebase-admin/firestore` / `protobufjs`
 *   imports so Cloudflare Workers (`workerd`) never hits `new Function()` (`Codegen`).
 */
import { getApps, initializeApp, type App, type Credential } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import {
    createDocument,
    deleteDocument,
    getDocument,
    getGoogleOAuthAccessToken,
    queryCollection,
    setDocument,
    updateDocument,
    type QueryFilter,
    type QueryOrder,
} from "./rest";

let _app: App | null = null;
let _auth: Auth | null = null;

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

const webCryptoCredential: Credential = {
    getAccessToken: () => getGoogleOAuthAccessToken(),
};

function getAdminApp(): App {
    if (_app) return _app;
    if (getApps().length > 0) {
        _app = getApps()[0];
        return _app;
    }

    const projectId = stripWrappingQuotes(process.env.FIREBASE_PROJECT_ID);
    if (!projectId) {
        console.error("[admin.ts] Missing FIREBASE_PROJECT_ID");
        throw new Error(
            "Missing Firebase Admin SDK environment variables. Ensure FIREBASE_PROJECT_ID is set."
        );
    }

    _app = initializeApp({
        projectId,
        credential: webCryptoCredential,
    });
    return _app;
}

function getLazyAuth(): Auth {
    if (!_auth) {
        _auth = getAuth(getAdminApp());
    }
    return _auth;
}

export const adminAuth: Auth = new Proxy({} as Auth, {
    get(_target, prop, receiver) {
        const instance = getLazyAuth();
        const value = Reflect.get(instance, prop, receiver);
        return typeof value === "function" ? value.bind(instance) : value;
    },
});

// ---------------------------------------------------------------------------
// Minimal Firestore-compatible adapter backed by edge-safe REST helpers
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RestDocData = Record<string, any>;

export interface RestDocSnapshot {
    readonly id: string;
    readonly exists: boolean;
    readonly ref: RestDocRef;
    data(): RestDocData | undefined;
}

export interface RestQueryDocSnapshot extends RestDocSnapshot {
    data(): RestDocData;
}

export interface RestQuerySnapshot {
    readonly docs: RestQueryDocSnapshot[];
    readonly empty: boolean;
    readonly size: number;
    forEach(cb: (doc: RestQueryDocSnapshot) => void): void;
}

export interface RestDocRef {
    readonly id: string;
    readonly path: string;
    readonly collectionPath: string;
    get(): Promise<RestDocSnapshot>;
    set(data: RestDocData, options?: { merge?: boolean }): Promise<void>;
    update(data: RestDocData): Promise<void>;
    delete(): Promise<void>;
    collection(subPath: string): RestQuery;
}

function makeDocSnapshot(ref: RestDocRef, raw: RestDocData | null): RestDocSnapshot {
    return {
        id: ref.id,
        exists: raw !== null,
        ref,
        data: () => (raw !== null ? raw : undefined),
    };
}

function makeQueryDocSnapshot(ref: RestDocRef, raw: RestDocData): RestQueryDocSnapshot {
    return {
        id: ref.id,
        exists: true,
        ref,
        data: () => raw,
    };
}

function makeDocRef(collectionPath: string, docId: string): RestDocRef {
    const path = `${collectionPath}/${docId}`;
    const ref: RestDocRef = {
        id: docId,
        path,
        collectionPath,
        async get() {
            const raw = await getDocument(collectionPath, docId);
            return makeDocSnapshot(ref, raw);
        },
        async set(data, options) {
            await setDocument(collectionPath, docId, data, options?.merge ?? false);
        },
        async update(data) {
            await updateDocument(collectionPath, docId, data);
        },
        async delete() {
            await deleteDocument(collectionPath, docId);
        },
        collection(subPath: string) {
            return makeQuery(`${path}/${subPath}`);
        },
    };
    return ref;
}

export interface RestQuery {
    readonly path: string;
    doc(docId?: string): RestDocRef;
    add(data: Record<string, unknown>): Promise<RestDocRef>;
    where(field: string, op: string, value: unknown): RestQuery;
    orderBy(field: string, direction?: "asc" | "desc"): RestQuery;
    limit(n: number): RestQuery;
    count(): { get(): Promise<{ data(): { count: number } }> };
    get(): Promise<RestQuerySnapshot>;
}

function makeQuery(
    collectionPath: string,
    filters: QueryFilter[] = [],
    orders: QueryOrder[] = [],
    limitCount?: number
): RestQuery {
    return {
        path: collectionPath,
        doc(docId?: string) {
            const id = docId ?? crypto.randomUUID().replace(/-/g, "").slice(0, 20);
            return makeDocRef(collectionPath, id);
        },
        async add(data: Record<string, unknown>) {
            const created = await createDocument(collectionPath, data);
            return makeDocRef(collectionPath, created.id);
        },
        where(field: string, op: string, value: unknown) {
            return makeQuery(collectionPath, [...filters, { field, op, value }], orders, limitCount);
        },
        orderBy(field: string, direction: "asc" | "desc" = "asc") {
            return makeQuery(collectionPath, filters, [...orders, { field, direction }], limitCount);
        },
        limit(n: number) {
            return makeQuery(collectionPath, filters, orders, n);
        },
        count() {
            return {
                async get() {
                    const rows = await queryCollection(collectionPath, filters, orders, limitCount);
                    return { data: () => ({ count: rows.length }) };
                },
            };
        },
        async get() {
            const rows = await queryCollection(collectionPath, filters, orders, limitCount);
            const docs = rows.map((r) =>
                makeQueryDocSnapshot(makeDocRef(collectionPath, r.id), r.data)
            );
            return {
                docs,
                empty: docs.length === 0,
                size: docs.length,
                forEach(cb) {
                    docs.forEach(cb);
                },
            };
        },
    };
}

interface PendingOp {
    run: () => Promise<void>;
}

export interface RestTransaction {
    get(ref: RestDocRef): Promise<RestDocSnapshot>;
    set(ref: RestDocRef, data: RestDocData, options?: { merge?: boolean }): RestTransaction;
    update(ref: RestDocRef, data: RestDocData): RestTransaction;
    delete(ref: RestDocRef): RestTransaction;
}

export interface RestWriteBatch {
    set(ref: RestDocRef, data: RestDocData, options?: { merge?: boolean }): RestWriteBatch;
    update(ref: RestDocRef, data: RestDocData): RestWriteBatch;
    delete(ref: RestDocRef): RestWriteBatch;
    commit(): Promise<void>;
}

export const adminDb = {
    collection(collectionPath: string): RestQuery {
        return makeQuery(collectionPath);
    },
    batch(): RestWriteBatch {
        const ops: PendingOp[] = [];
        const batch: RestWriteBatch = {
            set(ref, data, options) {
                ops.push({ run: () => ref.set(data, options) });
                return batch;
            },
            update(ref, data) {
                ops.push({ run: () => ref.update(data) });
                return batch;
            },
            delete(ref) {
                ops.push({ run: () => ref.delete() });
                return batch;
            },
            async commit() {
                for (const op of ops) {
                    await op.run();
                }
            },
        };
        return batch;
    },
    async runTransaction<T>(fn: (tx: RestTransaction) => Promise<T>): Promise<T> {
        const ops: PendingOp[] = [];
        const tx: RestTransaction = {
            async get(ref: RestDocRef) {
                return ref.get();
            },
            set(ref, data, options) {
                ops.push({ run: () => ref.set(data, options) });
                return tx;
            },
            update(ref, data) {
                ops.push({ run: () => ref.update(data) });
                return tx;
            },
            delete(ref) {
                ops.push({ run: () => ref.delete() });
                return tx;
            },
        };
        const result = await fn(tx);
        for (const op of ops) {
            await op.run();
        }
        return result;
    },
};
