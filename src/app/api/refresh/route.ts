import { revalidatePath } from "next/cache";
import { isSame } from "@/lib/orders/compare";
import { refreshSecret } from "@/lib/refresh";

/** The server calls it once when it starts, see `lib/refresh`. */
export async function POST(request: Request) {
  const secret = refreshSecret();
  if (!secret || !isSame(request.headers.get("x-refresh-secret") ?? "", secret)) {
    return new Response(null, { status: 401 });
  }
  revalidatePath("/", "layout");
  return new Response(null, { status: 204 });
}
