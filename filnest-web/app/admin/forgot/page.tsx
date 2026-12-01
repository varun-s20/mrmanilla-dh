import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "../_components/AuthCard";
import { ForgotForm } from "../_components/AuthForms";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <AuthCard
      title="Reset your password"
      intro="Enter the email you sign in with and we'll send you a link to choose a new password."
      foot={<Link className="link" href="/admin/login">Back to sign in</Link>}
    >
      <ForgotForm />
    </AuthCard>
  );
}
