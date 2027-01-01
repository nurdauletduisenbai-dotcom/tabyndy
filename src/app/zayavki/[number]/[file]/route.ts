import { readOrderFile } from "@/lib/orders/order-store";
import { isSignedIn } from "@/lib/orders/session";
import { isOrderNumber } from "@/lib/orders/statuses";

/** Only these open in the browser; anything else a buyer sent is downloaded. */
const PICTURES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** A file of an order, for the signed-in owner only. */
export async function GET(_request: Request, { params }: RouteContext<"/zayavki/[number]/[file]">) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const { number, file } = await params;
  const found = isOrderNumber(number) && /^\d$/.test(file) && (await readOrderFile(number, Number(file)));
  if (!found) return new Response(null, { status: 404 });

  const isPicture = PICTURES.includes(found.type);
  const name = `filename*=UTF-8''${encodeURIComponent(found.name)}`;
  return new Response(new Uint8Array(found.data), {
    headers: {
      "Content-Type": isPicture ? found.type : "application/octet-stream",
      "Content-Disposition": `${isPicture ? "inline" : "attachment"}; ${name}`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
