import type { IncomingOrder } from "@/lib/orders/order-store";
import { normalizePhone } from "@/components/sites/tabyldy/lib/phone";
import { MAX_FILES, MAX_SENT_BYTES } from "@/components/sites/tabyldy/order/order-limits";

const MAX_ROWS = 40;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function parse(json: FormDataEntryValue | null): unknown {
  if (typeof json !== "string") return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Takes from the form only what an order may hold; null when it is not an order. */
export async function readOrder(form: FormData): Promise<IncomingOrder | null> {
  const sent = parse(form.get("order"));
  if (!isRecord(sent) || !Array.isArray(sent.rows) || sent.rows.length > MAX_ROWS) return null;
  const product = text(sent.product, 80);
  const phone = normalizePhone(text(sent.phone, 40));
  if (!product || !phone) return null;

  const files = form.getAll("file").filter((entry) => entry instanceof File);
  if (files.length > MAX_FILES || files.some(({ size }) => size > MAX_SENT_BYTES)) return null;
  return {
    product,
    phone,
    buyer: text(sent.buyer, 60),
    total: text(sent.total, 60),
    rows: sent.rows
      .filter(isRecord)
      .map(({ label, value }) => ({ label: text(label, 80), value: text(value, 2000) })),
    files: await Promise.all(
      files.map(async (file) => ({
        name: file.name.slice(0, 120),
        type: file.type.slice(0, 80),
        data: Buffer.from(await file.arrayBuffer()),
      })),
    ),
  };
}
