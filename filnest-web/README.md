# FilNest website (Next.js + Supabase)

The FilNest listing site: the approved **Design 1** from the `manila` repo, ported to Next.js 16, with a backend for leads and an admin area.

| Part | Service |
|---|---|
| Hosting | Vercel (Next.js 16, App Router, Cache Components) |
| Database, photo storage, admin login | Supabase (Postgres, Storage, Auth), Singapore region |
| Email | Resend |
| Spam protection | Cloudflare Turnstile, plus a honeypot, a minimum fill time and a per-IP rate limit |

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Without Supabase settings, the public site runs on the bundled seed data (`data/properties.ts`), read-only. Forms answer "couldn't send" and the admin shows a "not connected" notice. A production deployment on Vercel refuses to start without the database, so a missing setting can't publish stale prices.

Other scripts:

| Command | What it does |
|---|---|
| `npm run typecheck` | Generates route types and runs `tsc`. |
| `npm run lint` | ESLint. |
| `npm run db:seed` | Loads the Bel-Air II listing and the coming-soon cards into Supabase and uploads the 79 photos. `-- --dry-run` checks the files without touching Supabase. `-- --force` replaces listings that are already there. |
| `npm run admin:create -- name@example.com` | Creates an admin (and prints a one-time password), or gives an existing user admin access. `--password "…"` sets the password; `--remove` takes access away. |

The scripts run on Node 24's built-in TypeScript support and read `.env.local`.

## Set up Supabase (once per environment)

1. **Create a project** at supabase.com. Region: **Southeast Asia (Singapore)**, the closest to Manila. Use the free plan while building and **Pro ($25/month) before launch**: free projects pause after a week of low activity, and Pro adds daily backups.
2. **Create the tables.** Open *SQL Editor*, paste [`supabase/migrations/20261130090000_init.sql`](supabase/migrations/20261130090000_init.sql) and run it. With the Supabase CLI you can run `npx supabase link` and then `npx supabase db push` instead. This creates the tables, the row level security rules, the `listing-photos` bucket and its access rules.
3. **Copy the keys** from *Project Settings → API* into `.env.local` (start from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server only; never give it a `NEXT_PUBLIC_` name)
4. **Load the listing:** `npm run db:seed`.
5. **Create the admin:** `npm run admin:create -- nelson@…`. Sign in at `/admin/login` and change the password under *Account*.
6. **Auth settings** (*Authentication* in the dashboard):
   - *Sign In / Providers → Email*: turn **off** "Allow new users to sign up". Admins are only created with the script.
   - *URL Configuration*:
     - Site URL: `https://www.filnest.com`
     - Redirect URLs: `https://www.filnest.com/**`, `http://localhost:3000/**`, and your Vercel preview pattern (`https://*-<team>.vercel.app/**`).
   - *Emails → Templates → Reset password*: change the link so it works on any device:
     ```html
     <h2>Reset your FilNest admin password</h2>
     <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/reset">Choose a new password</a></p>
     <p>The link works once and expires in an hour. If you didn't ask for this, ignore this email.</p>
     ```
   - *Emails → SMTP Settings*: switch on custom SMTP with Resend (host `smtp.resend.com`, port 465, user `resend`, password = a Resend API key, sender `alerts@filnest.com`). Supabase's built-in mailer is for testing only and sends about 2 emails an hour.
   - Optional, Pro plan: *Attack Protection → Prevent use of leaked passwords*.

### Local database instead of a cloud project (optional)

Install the CLI (`npm i -D supabase`), start Docker Desktop, then run `npx supabase init` and `npx supabase start`. The migration is applied automatically. Put the printed API URL and keys in `.env.local`. Reset emails show up in the local mail viewer (Mailpit, link printed by `supabase start`). Photos from `127.0.0.1` work because `next.config.ts` allows local image hosts when Supabase is local.

## Email (Resend)

1. Create a Resend account and add the domain **filnest.com**. Add the DNS records it shows (SPF, DKIM, and optionally DMARC) at the domain's DNS host (GoDaddy).
2. Set `RESEND_API_KEY`, `RESEND_FROM="FilNest <alerts@filnest.com>"` and `LEAD_NOTIFY_TO` (comma-separated inboxes).

Each lead sends:
- **an alert to the agent**, with Call, WhatsApp and "Open in admin" buttons. Reply-To is the buyer, so replying answers them directly.
- **a confirmation to the buyer**, only if they gave an email address and passed the Turnstile check. It repeats nothing the visitor typed, so the form can't be used to send messages to strangers. Turn it off with `LEAD_AUTOREPLY=false`.

Both use idempotency keys, so a retry can't send twice. A failed alert is flagged on the lead in the admin and counted on the dashboard. Without `RESEND_API_KEY`, emails are printed to the server console instead.

## Spam protection (Cloudflare Turnstile)

Create a Turnstile widget in Cloudflare (mode: *Managed*). Add the domains `filnest.com`, `www.filnest.com`, your `*.vercel.app` preview domain and `localhost`. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.

The widget is invisible unless Cloudflare wants a click. For tests, use Cloudflare's always-pass keys (listed in `.env.example`).

## Deploy to Vercel

1. Set up and seed the production Supabase project first (above): the build reads the listings.
2. Import the repo into Vercel (Pro plan for a commercial site). `vercel.json` pins server functions to Singapore (`sin1`), next to the database.
3. Add every variable from `.env.example` under *Settings → Environment Variables*, for both Production and Preview.
4. *Settings → Domains*: add `www.filnest.com` and `filnest.com` (redirecting to www). At GoDaddy, point the records Vercel shows (an A record for the apex domain, a CNAME for www). philippineslistingservice.com can be added as another domain that redirects to www.filnest.com.
5. Update the Supabase *URL Configuration* (above) with the final domain.

### Go-live checklist

- [ ] Supabase on Pro, migration applied, sign-ups off, URLs and reset template set, SMTP through Resend
- [ ] `npm run db:seed` against production; listing checked in `/admin`
- [ ] Admin account created for the client; password changed
- [ ] Resend domain verified; a test enquiry reaches `LEAD_NOTIFY_TO`; the buyer copy arrives
- [ ] Turnstile keys set; test form passes
- [ ] `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_GA_ID` set
- [ ] Domain live on Vercel with HTTPS

## How it works

### Listings

- `lib/properties.ts` is the only way pages read listings. It reads three tables (properties, rooms, photos) with the public key; row level security limits that key to published listings. `lib/db/assemble.ts` turns the rows into the same `Listing` shape the pages used before, so no page changed.
- The result is cached (`"use cache"`, tag `properties`, `cacheLife("hours")`). Every admin save calls `updateTag("properties")`, so the site shows the change on the next page load.
- If you edit rows directly in the Supabase table editor, the site catches up within the hour. Press **Refresh the live site** on the dashboard to see it straight away.
- Statuses:

  | Status | Where it appears |
  |---|---|
  | `draft` | Hidden from the public |
  | `coming-soon` | A card only |
  | `for-sale` / `sold` | Full listing page |

  A listing needs at least one photo before it can be published. The last published listing can't be unpublished or deleted, because the homepage, menus and contact page are built around it. If listings can't be loaded at all, `app/error.tsx` shows a page with Call and WhatsApp buttons.
- Curated photo picks: the 5-photo mosaic, the homepage "Today & Tomorrow" pairs and the fact-sheet strip. These are lists of photo ids on the property, chosen in the photo manager. Empty lists fall back to room covers. A database trigger removes deleted photos from the lists.

### Leads (`app/_actions/lead.ts`)

The form posts to a Server Action, which:
1. drops bots silently (honeypot field, under 2.5 s on the form);
2. validates every field again (`lib/leads/validate.ts`);
3. verifies Turnstile;
4. rate-limits per hashed IP (4 per 10 minutes, 12 per day; the raw IP is never stored);
5. saves the lead with the secret key, since the public key has no access to leads;
6. sends the emails after the response (`after()`).

The visitor sees a confirmation with an optional "Message us on WhatsApp" button.

### Admin (`/admin`)

- **Who gets in.** Admins are users with `app_metadata.role = "admin"`. Only the secret key can set this, through the script.
- **Three layers of checks:**
  1. `proxy.ts` refreshes the session cookie and sends everyone else to the login page;
  2. every page and Server Action checks again (`lib/auth.ts`; actions ask the Auth server, not just the cookie);
  3. the database enforces the same rule through row level security, because admin edits run as the signed-in user, not with the secret key.
- **Sign-in.** It has a Turnstile check because sign-in calls reach Supabase from our server's IP, so Supabase's own per-IP limits don't apply. Password reset never reveals whether an email has an account.
- **Photos** upload straight from the browser to Storage with one-time signed URLs, after the browser shrinks them to at most 2400 px. Large phone photos never pass through Vercel, whose request limit is 4.5 MB.
- **Pages:**

  | Page | What it does |
  |---|---|
  | Dashboard | Counts, latest leads, setup warnings, refresh button |
  | Leads | Filter, search, status and private notes, CSV export (protected against spreadsheet formula injection), delete |
  | Listings | Create, edit every field, price and status, one-click "Mark as sold", feature on the homepage, delete |
  | Rooms & photos | Add, rename, reorder and delete rooms; upload and reorder photos; room cover and card photo; picks; descriptions; one "as it is today" photo per room |
  | Account | Change password |

## Where things live

| Path | What it is |
|---|---|
| `supabase/migrations/` | Database schema, access rules, storage bucket. |
| `lib/properties.ts`, `lib/db/` | Listing reads, row types, row → page mapping. |
| `lib/supabase/` | Supabase clients: `public` (cached reads), `server` (signed-in admin), `service` (secret key, leads only), `browser` (photo uploads). |
| `lib/auth.ts` | Admin checks for pages, actions and route handlers. |
| `proxy.ts` | Session refresh and the admin gate. |
| `app/_actions/lead.ts`, `lib/leads/`, `lib/turnstile.ts`, `lib/email/` | Lead capture, validation, spam check, emails. |
| `app/admin/` | Admin pages (`(panel)/`), sign-in pages, Server Actions (`_actions/`), shared parts (`_components/`), styles (`admin.css`). |
| `app/auth/confirm/` | Landing route for password-reset links. |
| `scripts/` | Seed and create-admin scripts. |
| `data/properties.ts` | Seed data and the read-only fallback. Editing it doesn't change a seeded site. |
| `lib/site.ts` | Brand, domain, agent name, phone and the public email. |
| `app/(site)/`, `app/(print)/`, `components/` | Public pages, the printable fact sheet and UI components. |
| `public/images/property/` | The original photos. The seed uploads them to Storage; the homepage still uses a few directly. |

## Changes from the static site

- Clean URLs (`/properties/bel-air-ii-makati-house-and-lot` instead of `bel-air-property.html`). The old `.html` URLs redirect.
- The listing page and fact sheet are built from data, so they work for the next 5–7 properties. Sections without content, such as "As it stands" without as-is photos, are left out, and the renovation-concept wording only appears when the listing's gallery is concepts.
- Images go through `next/image`, which serves WebP and lazy-loads them.
- Fact sheet fixes: the hero photo no longer covers the price strip and details table, and the PDF prints on one A4 page.
- The Design 1 / Design 2 switch bar is gone because the client locked Design 1. `/v2` redirects home.
- Client changes from 27 Nov:
  - the brand is **FilNest**;
  - the price is **₱165,700,000**;
  - the pitch lines appear beside the price;
  - a "Submit your Letter of Intent, now!" call to action opens WhatsApp.
- Forms now save the lead and email the agent (they used to open WhatsApp or the visitor's email app).

## Still open (client)

- **FilNest.com.** Ownership and DNS access are needed for the domain, Resend and the Supabase sender. Until then, canonical URLs, the sitemap and share previews use `https://www.filnest.com` (override with `NEXT_PUBLIC_SITE_URL`).
- **Inboxes.** Which address receives leads (`LEAD_NOTIFY_TO`), and the public address in `lib/site.ts` (`hello@filnest.com` is a placeholder).
- **Property details.** Floor area, bedroom and bathroom counts. Once known, enter them in the admin.
- **Stock photos.** The 11 `public/images/stock/plsm-*.jpg` files were never in the original repo; those spots show a navy gradient.
- **Homepage copy.** The homepage text is written for Bel-Air II. When it sells, the homepage needs new copy, even though the featured listing itself can be switched in the admin.
- **Privacy policy.** It now covers stored leads, emails and Turnstile. Have the client's lawyer review it before launch.
