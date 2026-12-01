"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";

export type AuthFormState = { error?: string; message?: string } | null;

const MIN_PASSWORD = 10;
const NOT_CONFIGURED = "The database isn't connected yet. Add the Supabase settings to .env.local (see README).";

/** Only ever continue to an admin page, never to another site. */
const safeNext = (next: unknown) => (typeof next === "string" && /^\/admin(\/[\w\-/]*)?$/.test(next) ? next : "/admin");

async function requestIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  // Turnstile stops scripted password guessing (sign-in calls reach Supabase from our server's IP).
  if ((await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), await requestIp(), "login")) === "failed") {
    return { error: "The security check didn't go through. Please try again." };
  }

  const db = await createSupabaseServerClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "That email and password don't match an admin account." };
  if (data.user.app_metadata?.role !== "admin") {
    await db.auth.signOut();
    return { error: "This account doesn't have admin access." };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured) {
    const db = await createSupabaseServerClient();
    await db.auth.signOut();
  }
  redirect("/admin/login");
}

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter the email address you sign in with." };

  if ((await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), await requestIp(), "reset")) === "failed") {
    return { error: "The security check didn't go through. Please try again." };
  }

  const db = await createSupabaseServerClient();
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${await requestOrigin()}/auth/confirm?next=/admin/reset`,
  });
  if (error) console.error("[auth] reset email:", error.message);
  // Same answer either way, so the form can't be used to find out who has an account.
  return { message: "If that address has an admin account, a reset link is on its way. It works once and expires in an hour." };
}

export async function updatePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { db } = await requireAdmin();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const { error } = await db.auth.updateUser({ password });
  if (error) {
    const weak = /weak|pwned|leaked|characters/i.test(error.message);
    return { error: weak ? `Choose a stronger password: ${error.message}` : "The password wasn't changed. Please try again." };
  }
  if (formData.get("then") === "dashboard") redirect("/admin?password=updated");
  return { message: "Password updated." };
}
