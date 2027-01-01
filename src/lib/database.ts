import { existsSync } from "node:fs";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { type Firestore, getFirestore } from "firebase-admin/firestore";

/**
 * Where the key of the Firebase project comes from:
 * FIREBASE_SERVICE_ACCOUNT holds the whole JSON key (hosting), or
 * GOOGLE_APPLICATION_CREDENTIALS holds the path of the key file (this computer).
 */
const inlineKey = () => process.env.FIREBASE_SERVICE_ACCOUNT;
const keyFile = () => process.env.GOOGLE_APPLICATION_CREDENTIALS;
const testDatabase = () => process.env.FIRESTORE_EMULATOR_HOST;

export function isStoreReady() {
  const file = keyFile();
  return !!(inlineKey() || testDatabase() || (file && existsSync(/* turbopackIgnore: true */ file)));
}

let database: Firestore | undefined;

export function connect() {
  if (database) return database;
  const name = "orders";
  const key = inlineKey();
  const app =
    getApps().find((known) => known.name === name) ??
    initializeApp(
      testDatabase()
        ? { projectId: "demo-magic-puzzle" }
        : { credential: key ? cert(JSON.parse(key)) : applicationDefault() },
      name,
    );
  database = getFirestore(app);
  return database;
}
