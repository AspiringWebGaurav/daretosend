/**
 * Firebase Admin SDK — server-only lazy singleton.
 * Never import this file in client components or pages using "use client".
 *
 * Initialized lazily on first property/method access so Next.js build-time
 * page-data collection does not fail when runtime-only secrets are absent
 * (e.g., Cloudflare Workers Builds Linux CI).
 */
import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let _app: App | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

function getAdminApp(): App {
    if (_app) return _app;
    if (getApps().length > 0) {
        _app = getApps()[0];
        return _app;
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (!projectId || !clientEmail || !privateKey) {
        throw new Error(
            "Missing Firebase Admin SDK environment variables. " +
            "Ensure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY are set."
        );
    }

    _app = initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
    });
    return _app;
}

function getLazyAuth(): Auth {
    if (!_auth) {
        _auth = getAuth(getAdminApp());
    }
    return _auth;
}

function getLazyDb(): Firestore {
    if (!_db) {
        _db = getFirestore(getAdminApp());
    }
    return _db;
}

export const adminAuth: Auth = new Proxy({} as Auth, {
    get(_target, prop, receiver) {
        const instance = getLazyAuth();
        const value = Reflect.get(instance, prop, receiver);
        return typeof value === "function" ? value.bind(instance) : value;
    },
});

export const adminDb: Firestore = new Proxy({} as Firestore, {
    get(_target, prop, receiver) {
        const instance = getLazyDb();
        const value = Reflect.get(instance, prop, receiver);
        return typeof value === "function" ? value.bind(instance) : value;
    },
});
