import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

/**
 * Firebase Admin is only used to verify ID tokens sent by the client after Google sign-in.
 *
 * Preferred setup (production): a service account via env vars
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 * Verifying ID tokens only needs the project ID (Google's public keys are fetched
 * automatically), so FIREBASE_PROJECT_ID alone also works for local development.
 */
const initFirebaseAdmin = () => {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Env vars usually store the key with literal "\n"; convert back to real newlines.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID is not set");
  }

  if (clientEmail && privateKey) {
    return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  return initializeApp({ projectId });
};

export const verifyFirebaseIdToken = (idToken) => getAuth(initFirebaseAdmin()).verifyIdToken(idToken);
