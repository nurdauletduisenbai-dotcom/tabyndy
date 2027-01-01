"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { addressOf, isOverLimit } from "@/lib/limit";
import { setOrderStatus } from "@/lib/orders/order-store";
import { endSession, isPasswordRight, isSignedIn, startSession } from "@/lib/orders/session";
import { isOrderNumber, isOrderStatus } from "@/lib/orders/statuses";

const WRONG_PASSWORD_PAUSE_MS = 1000;
/** Attempts in ten minutes from one address. */
const MAX_ATTEMPTS = 20;

export interface SignInState {
  error: string;
}

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
  if (isOverLimit(`sign-in ${addressOf(await headers())}`, MAX_ATTEMPTS)) {
    return { error: "Слишком много попыток. Подождите 10 минут." };
  }
  if (!isPasswordRight(String(form.get("password") ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_PAUSE_MS));
    return { error: "Пароль не подошёл." };
  }
  await startSession();
  revalidatePath("/zayavki", "layout");
  return { error: "" };
}

export async function signOut() {
  await endSession();
  revalidatePath("/zayavki", "layout");
}

export async function changeStatus(form: FormData) {
  const number = form.get("number");
  const status = form.get("status");
  if (!(await isSignedIn()) || !isOrderNumber(number) || !isOrderStatus(status)) return;
  await setOrderStatus(number, status);
  revalidatePath("/zayavki", "layout");
}
