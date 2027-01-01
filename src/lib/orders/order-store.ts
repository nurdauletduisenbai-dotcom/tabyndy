import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, type Firestore, getFirestore, Timestamp } from "firebase-admin/firestore";
import { isOrderStatus, type OrderStatus } from "./statuses";

const ORDERS = "orders";
const FILES = "files";
/** The page shows this many of the latest orders. */
export const SHOWN_AT_ONCE = 200;
/** The privacy policy promises this term. */
const KEEP_DAYS = 90;
const DAY_MS = 86_400_000;
const CLEAN_AT_ONCE = 20;

export interface IncomingOrder {
  product: string;
  phone: string;
  buyer: string;
  total: string;
  rows: { label: string; value: string }[];
  files: { name: string; type: string; data: Buffer }[];
}

export interface SavedOrder extends Omit<IncomingOrder, "files"> {
  number: string;
  status: OrderStatus;
  createdAt: Date | null;
  /** Names only, in the order of saving; the file itself is read by its place. */
  files: string[];
}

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

function connect() {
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

/** "270114-4F2A9C": the day in Astana and a random part. */
function orderNumber(now: Date) {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Almaty" }).format(now);
  return `${day.slice(2).replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Saves the order with its files in one step and returns its number. */
export async function saveOrder({ files, ...order }: IncomingOrder) {
  const now = new Date();
  const number = orderNumber(now);
  const store = connect();
  const entry = store.collection(ORDERS).doc(number);
  const batch = store.batch();
  batch.create(entry, {
    number,
    status: "новая" satisfies OrderStatus,
    ...order,
    // The whole order as one text, easy to read in the Firebase console.
    text: order.rows.map(({ label, value }) => `${label}: ${value}`).join("\n"),
    files: files.map(({ name }) => name),
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(now.getTime() + KEEP_DAYS * DAY_MS),
  });
  files.forEach((file, index) => batch.create(entry.collection(FILES).doc(String(index + 1)), file));
  await batch.commit();
  return number;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The latest orders, newest first. */
export async function listOrders(): Promise<SavedOrder[]> {
  const found = await connect().collection(ORDERS).orderBy("createdAt", "desc").limit(SHOWN_AT_ONCE).get();
  return found.docs.map((entry) => {
    const saved: Record<string, unknown> = entry.data();
    return {
      number: entry.id,
      // The status can be edited by hand in the Firebase console.
      status: isOrderStatus(saved.status) ? saved.status : "новая",
      product: text(saved.product),
      phone: text(saved.phone),
      buyer: text(saved.buyer),
      total: text(saved.total),
      createdAt: saved.createdAt instanceof Timestamp ? saved.createdAt.toDate() : null,
      rows: list(saved.rows).map((row) => {
        const { label, value } = (row ?? {}) as Record<string, unknown>;
        return { label: text(label), value: text(value) };
      }),
      files: list(saved.files).map(text),
    };
  });
}

export async function setOrderStatus(number: string, status: OrderStatus) {
  await connect().collection(ORDERS).doc(number).update({ status });
}

/** A file of the order by its place, counted from 1. */
export async function readOrderFile(number: string, place: number) {
  const entry = await connect().collection(ORDERS).doc(number).collection(FILES).doc(String(place)).get();
  const saved: Record<string, unknown> = entry.data() ?? {};
  if (!Buffer.isBuffer(saved.data)) return null;
  return { name: text(saved.name), type: text(saved.type), data: saved.data };
}

/** Deletes the orders whose term is over, together with their files. */
export async function deleteExpiredOrders() {
  const store = connect();
  const expired = await store
    .collection(ORDERS)
    .where("expiresAt", "<", Timestamp.now())
    .limit(CLEAN_AT_ONCE)
    .get();
  for (const { ref } of expired.docs) await store.recursiveDelete(ref);
}
