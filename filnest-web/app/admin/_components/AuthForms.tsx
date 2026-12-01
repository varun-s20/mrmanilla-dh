"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Turnstile, type TurnstileHandle } from "@/components/Turnstile";
import { requestPasswordReset, signIn, signOut, updatePassword, type AuthFormState } from "../_actions/auth";
import { useFormAction } from "./useFormAction";

const NOTICES: Record<string, { tone: "error" | "info"; text: string }> = {
  "not-admin": { tone: "error", text: "This account doesn't have admin access. Sign in with an admin account." },
  link: { tone: "error", text: "That link has expired or was already used. Request a new one below." },
};

function Flash({ state }: { state: AuthFormState }) {
  if (state?.error) return <p className="a-flash a-flash--error" role="alert">{state.error}</p>;
  if (state?.message) return <p className="a-flash a-flash--ok" role="status">{state.message}</p>;
  return null;
}

/** Turnstile tokens work once: get a new one after every failed attempt. */
function useFreshTurnstile(state: AuthFormState) {
  const ref = useRef<TurnstileHandle>(null);
  useEffect(() => {
    if (state?.error) ref.current?.reset();
  }, [state]);
  return ref;
}

export function LoginForm({ next = "/admin", notice }: { next?: string; notice?: string | null }) {
  const [state, onSubmit, pending] = useFormAction(signIn, null);
  const turnstile = useFreshTurnstile(state);
  const n = notice ? NOTICES[notice] : undefined;
  return (
    <form onSubmit={onSubmit} noValidate>
      {n && !state && <p className={`a-flash a-flash--${n.tone}`}>{n.text}</p>}
      <Flash state={state} />
      <input type="hidden" name="next" value={next} />
      <div className="a-field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      </div>
      <div className="a-field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Turnstile ref={turnstile} action="login" />
      <button className="a-btn a-btn--block" type="submit" disabled={pending} style={{ marginTop: 8 }}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {notice === "not-admin" && (
        <button type="button" className="a-btn a-btn--ghost a-btn--block" style={{ marginTop: 8 }} onClick={() => signOut()}>
          Sign out of this account
        </button>
      )}
    </form>
  );
}

/** Reads ?next= and ?error= from the address bar (must sit inside <Suspense>). */
export function LoginFormFromUrl() {
  const params = useSearchParams();
  return <LoginForm next={params.get("next") ?? "/admin"} notice={params.get("error")} />;
}

export function ForgotForm() {
  const [state, onSubmit, pending] = useFormAction(requestPasswordReset, null);
  const turnstile = useFreshTurnstile(state);
  if (state?.message) {
    return (
      <>
        <Flash state={state} />
        <Link className="a-btn a-btn--ghost a-btn--block" href="/admin/login">
          Back to sign in
        </Link>
      </>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <Flash state={state} />
      <div className="a-field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      </div>
      <Turnstile ref={turnstile} action="reset" />
      <button className="a-btn a-btn--block" type="submit" disabled={pending} style={{ marginTop: 8 }}>
        {pending ? "Sending…" : "Email me a reset link"}
      </button>
    </form>
  );
}

export function PasswordForm({ then }: { then?: "dashboard" }) {
  const [state, onSubmit, pending] = useFormAction(updatePassword, null);
  return (
    <form onSubmit={onSubmit} noValidate>
      <Flash state={state} />
      {then && <input type="hidden" name="then" value={then} />}
      <div className="a-field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
        <small>At least 10 characters. A short sentence is easy to remember and hard to guess.</small>
      </div>
      <div className="a-field">
        <label htmlFor="confirm">Repeat the new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
