"use client";

import { useActionState } from "react";
import { signIn } from "@/app/zayavki/actions";
import { Logo } from "../logo";

/** `ready` is false while the site has no password, or a too short one. */
export function SignInPage({ ready }: { ready: boolean }) {
  const [state, submit, pending] = useActionState(signIn, { error: "" });
  return (
    <main className="wrap grid flex-1 content-center justify-items-center py-16">
      <form action={submit} className="grid w-full max-w-sm gap-6">
        <Logo className="text-[1.5rem]" />
        <h1 className="t-2 m-0">Заявки</h1>
        {ready ? (
          <>
            <div className="field">
              <label htmlFor="orders-password">Пароль</label>
              <input
                id="orders-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-describedby={state.error ? "orders-password-error" : undefined}
              />
              {state.error && (
                <span id="orders-password-error" className="field-error" role="alert">
                  {state.error}
                </span>
              )}
            </div>
            <button type="submit" className="btn btn-block" disabled={pending}>
              {pending ? "Проверяем" : "Войти"}
            </button>
          </>
        ) : (
          <p className="m-0 text-ink-2">
            Вход пока закрыт: в настройках сайта нужен пароль ORDERS_PASSWORD, не короче 12 знаков.
          </p>
        )}
      </form>
    </main>
  );
}
