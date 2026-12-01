import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthCard } from "../_components/AuthCard";
import { LoginForm, LoginFormFromUrl } from "../_components/AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Sign in"
      intro="Manage listings, photos and buyer enquiries."
      foot={
        <>
          <Link className="link" href="/admin/forgot">Forgot your password?</Link>
          <span className="a-muted"> · </span>
          <Link className="link" href="/">Back to the website</Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <p className="a-flash a-flash--info">
          The database isn&apos;t connected yet. Add the Supabase settings to <code>.env.local</code> (see README), then restart the server.
        </p>
      )}
      <Suspense fallback={<LoginForm />}>
        <LoginFormFromUrl />
      </Suspense>
    </AuthCard>
  );
}
