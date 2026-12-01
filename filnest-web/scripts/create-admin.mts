/* Creates an admin user, or gives an existing user admin access.

   npm run admin:create -- nelson@example.com            new random password, printed once
   npm run admin:create -- nelson@example.com --password "a long passphrase"
   npm run admin:create -- someone@example.com --remove  take admin access away

   Admin access is app_metadata.role = "admin", which only the secret key can set. Needs
   NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local. */

import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const argv = process.argv.slice(2);
const email = argv.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const pwIndex = argv.indexOf("--password");
const givenPassword = pwIndex >= 0 ? argv[pwIndex + 1] : undefined;
const remove = argv.includes("--remove");

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: npm run admin:create -- name@example.com [--password "…"] [--remove]');
  process.exit(1);
}
if (givenPassword !== undefined && givenPassword.length < 10) {
  console.error("Use a password of at least 10 characters.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!url || !secret) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first (see README).");
  process.exit(1);
}
const { auth } = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(address: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === address);
    if (hit || data.users.length < 200) return hit ?? null;
  }
}

const existing = await findUser(email);

if (remove) {
  if (!existing) {
    console.log(`No user with ${email}.`);
    process.exit(0);
  }
  const { error } = await auth.admin.updateUserById(existing.id, { app_metadata: { role: null } });
  if (error) throw error;
  console.log(`${email} no longer has admin access. Their current session ends within the hour.`);
  process.exit(0);
}

const password = givenPassword ?? randomBytes(18).toString("base64url");

if (existing) {
  const { error } = await auth.admin.updateUserById(existing.id, {
    app_metadata: { ...existing.app_metadata, role: "admin" },
    email_confirm: true,
    ...(givenPassword ? { password } : {}),
  });
  if (error) throw error;
  console.log(`${email} is now an admin${givenPassword ? " (password updated)" : " (password unchanged)"}.`);
} else {
  const { error } = await auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "admin" } });
  if (error) throw error;
  console.log(`Created admin ${email}.`);
  if (!givenPassword) console.log(`Temporary password (shown once): ${password}\nSign in at /admin/login and change it under Account.`);
}
