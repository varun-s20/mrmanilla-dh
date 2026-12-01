import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PasswordForm } from "../../_components/AuthForms";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const { admin } = await requireAdmin();
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Account</h1>
          <p className="a-muted">Signed in as {admin.email}.</p>
        </div>
      </div>
      <section className="a-card" style={{ maxWidth: 520 }}>
        <h2>Change password</h2>
        <PasswordForm />
      </section>
      <section className="a-card" style={{ maxWidth: 520 }}>
        <h2>Adding another admin</h2>
        <p className="a-muted" style={{ margin: 0 }}>
          For security, new admins are added by your developer with <code>npm run admin:create</code>. Public sign-up is switched off.
        </p>
      </section>
    </>
  );
}
