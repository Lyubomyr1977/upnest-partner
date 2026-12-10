"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="adm-form">
      <label>Email<input name="email" type="email" autoComplete="username" required defaultValue={state?.email} key={state?.email ?? ""} /></label>
      <label>Пароль<input name="password" type="password" autoComplete="current-password" required /></label>
      {state?.error && <p className="adm-error" role="alert">{state.error}</p>}
      <button className="adm-btn" disabled={pending}>{pending ? "Вхід…" : "Увійти"}</button>
    </form>
  );
}
