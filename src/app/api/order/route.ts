/**
 * Stand-in for the live shop's order endpoint. It checks that the request looks like an order and
 * answers with a number, but stores nothing and tells no one: `trial` makes the dialog say so.
 */
export async function POST(request: Request) {
  const order: unknown = await request.json().catch(() => null);
  const isOrder =
    typeof order === "object" &&
    order !== null &&
    "product" in order &&
    typeof order.product === "string" &&
    "phone" in order &&
    typeof order.phone === "string";
  if (!isOrder) return Response.json({ error: "Not an order" }, { status: 400 });

  const id = `T-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  return Response.json({ id, trial: true });
}
