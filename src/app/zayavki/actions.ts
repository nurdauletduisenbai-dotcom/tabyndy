"use server";

import { revalidatePath } from "next/cache";
import { setOrderStatus } from "@/lib/orders/order-store";
import { endSession, isPasswordRight, isSignedIn, startSession } from "@/lib/orders/session";
import { isOrderNumber, isOrderStatus } from "@/lib/orders/statuses";

const WRONG_PASSWORD_PAUSE_MS = 1000;

export interface SignInState {
  error: string;
}

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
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
