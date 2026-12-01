import type { Metadata } from "next";
import { AuthCard } from "../_components/AuthCard";
import { PasswordForm } from "../_components/AuthForms";

export const metadata: Metadata = { title: "Choose a new password" };

/* Reached from the reset email (via /auth/confirm, which signs you in). proxy.ts and the
   updatePassword action both require that session. */
export default function ResetPage() {
  return (
    <AuthCard title="Choose a new password" intro="You're signed in from the reset link. Pick a new password to finish.">
      <PasswordForm then="dashboard" />
    </AuthCard>
  );
}
