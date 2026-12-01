-- FilNest schema: listings (properties -> rooms -> photos), leads, access rules and photo storage.
-- Apply with the Supabase CLI (`supabase db push`) or paste into the dashboard's SQL editor once.
--
-- Access model
--   * Visitors (anon key) can read listings that aren't drafts. Nothing else.
--   * Admins are signed-in users whose app_metadata.role is 'admin' (set by scripts/create-admin.ts).
--     app_metadata can only be changed with the secret key, so nobody can make themselves an admin.
--   * Leads are written by the server (secret key) after the spam checks, so the public key can't
--     insert or read them. Only admins can read and update them.

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------------------------

create type public.property_status as enum ('draft', 'coming-soon', 'for-sale', 'sold');
create type public.property_type as enum ('House & Lot', 'Lot', 'Condominium');
create type public.photo_kind as enum ('gallery', 'as-is');
create type public.lead_kind as enum ('viewing', 'enquiry', 'contact');
create type public.lead_status as enum ('new', 'contacted', 'viewing-booked', 'offer', 'closed', 'spam');

-- ---------------------------------------------------------------------------------------------
-- Properties
-- ---------------------------------------------------------------------------------------------

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint properties_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  status public.property_status not null default 'draft',
  featured boolean not null default false,
  position integer not null default 0,
  type public.property_type not null default 'House & Lot',

  title text not null default '',
  short_title text not null check (char_length(short_title) between 1 and 120),
  headline text not null default '',
  headline_em text not null default '',
  address text not null default '',
  area text not null default '',
  city text not null default '',
  crumbs text[] not null default '{}',

  price bigint check (price > 0),
  pitch text[] not null default '{}',
  accepts_loi boolean not null default false,
  reservation_fee bigint check (reservation_fee > 0),
  payment text not null default '',
  negotiation text not null default '',
  title_status text not null default '',
  turnover text not null default '',

  lot_area numeric(10, 2) check (lot_area > 0),
  orientation text not null default '',
  floor_area numeric(10, 2) check (floor_area > 0),
  bedrooms smallint check (bedrooms >= 0),
  bathrooms smallint check (bathrooms >= 0),
  homes_count smallint not null default 1 check (homes_count >= 0),
  homes text not null default '',
  utilities text not null default '',
  parking smallint not null default 0 check (parking >= 0),
  pool boolean not null default false,
  viewing_notice text not null default '',

  summary text not null default '',
  lede text not null default '',
  description text not null default '',
  note text not null default '',
  features text[] not null default '{}',
  highlights text[] not null default '{}',
  location_highlights text[] not null default '{}',
  -- [{ "value": "502 sqm", "label": "Lot area" }, ...]
  stats jsonb not null default '[]'::jsonb check (jsonb_typeof(stats) = 'array'),
  -- [{ "key": "health", "label": "Health", "icon": "hospital", "items": [{ "name": "...", "note": "..." }] }, ...]
  nearby jsonb not null default '[]'::jsonb check (jsonb_typeof(nearby) = 'array'),
  map_query text not null default '',
  -- Gallery photos are digital renovation concepts (shown beside real "as it stands" photos).
  concept_gallery boolean not null default false,

  -- Photo picks. Ids point at public.photos; a trigger removes deleted photos from the arrays.
  cover_photo_id uuid,                  -- card and share image
  mosaic uuid[] not null default '{}',  -- five photos at the top of the listing page
  compare uuid[] not null default '{}', -- "Today & Tomorrow" pairs on the homepage
  fact_sheet uuid[] not null default '{}', -- photo strip on the printable fact sheet
  placeholder_image text not null default '', -- image for a "coming soon" card

  seo_title text not null default '',
  seo_description text not null default '',
  og_title text not null default '',
  og_description text not null default '',
  og_image text not null default '',

  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The homepage features exactly one listing.
create unique index properties_single_featured on public.properties (featured) where featured;
create index properties_status_position_idx on public.properties (status, position);

create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Rooms and photos
-- ---------------------------------------------------------------------------------------------

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  label text not null check (char_length(label) between 1 and 60),
  position integer not null default 0,
  cover_photo_id uuid,
  created_at timestamptz not null default now(),
  unique (property_id, slug),
  unique (id, property_id)
);
create index rooms_property_idx on public.rooms (property_id, position);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  room_id uuid not null,
  kind public.photo_kind not null default 'gallery',
  storage_path text not null unique check (char_length(storage_path) <= 300),
  width integer check (width > 0),
  height integer check (height > 0),
  alt text not null default '' check (char_length(alt) <= 300),
  caption text not null default '' check (char_length(caption) <= 300),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- A photo's room must belong to the same property.
  foreign key (room_id, property_id) references public.rooms (id, property_id) on delete cascade
);
create index photos_room_idx on public.photos (room_id, kind, position);
create index photos_property_idx on public.photos (property_id);
-- One "as it stands today" photo per room.
create unique index photos_one_as_is_per_room on public.photos (room_id) where kind = 'as-is';

alter table public.properties
  add constraint properties_cover_photo_fk foreign key (cover_photo_id) references public.photos (id) on delete set null;
alter table public.rooms
  add constraint rooms_cover_photo_fk foreign key (cover_photo_id) references public.photos (id) on delete set null;
create index properties_cover_photo_idx on public.properties (cover_photo_id);
create index rooms_cover_photo_idx on public.rooms (cover_photo_id);

-- Keep the photo picks clean when a photo is deleted.
create or replace function public.forget_deleted_photo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.properties
     set mosaic = array_remove(mosaic, old.id),
         compare = array_remove(compare, old.id),
         fact_sheet = array_remove(fact_sheet, old.id)
   where id = old.property_id
     and (old.id = any (mosaic) or old.id = any (compare) or old.id = any (fact_sheet));
  return old;
end;
$$;

create trigger photos_forget_deleted after delete on public.photos
  for each row execute function public.forget_deleted_photo();

-- ---------------------------------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------------------------------

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  kind public.lead_kind not null,
  status public.lead_status not null default 'new',
  property_id uuid references public.properties (id) on delete set null,
  property_label text not null default '' check (char_length(property_label) <= 200),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 7 and 40),
  email text check (char_length(email) <= 254),
  buyer_type text check (char_length(buyer_type) <= 80),
  preferred_date date,
  preferred_time text check (char_length(preferred_time) <= 40),
  message text check (char_length(message) <= 4000),
  page_url text check (char_length(page_url) <= 500),
  notes text not null default '' check (char_length(notes) <= 10000),
  -- Salted hash of the sender's IP, only used for rate limiting. The raw IP is never stored.
  ip_hash text,
  user_agent text check (char_length(user_agent) <= 400),
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed', 'skipped')),
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_created_idx on public.leads (created_at desc);
create index leads_status_idx on public.leads (status, created_at desc);
create index leads_property_idx on public.leads (property_id);
create index leads_ip_recent_idx on public.leads (ip_hash, created_at desc);

create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------------------------

alter table public.properties enable row level security;
alter table public.rooms enable row level security;
alter table public.photos enable row level security;
alter table public.leads enable row level security;

create policy "Visitors read published properties" on public.properties
  for select to anon, authenticated using (status <> 'draft');
create policy "Admins manage properties" on public.properties
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Visitors read rooms of published properties" on public.rooms
  for select to anon, authenticated
  using (exists (select 1 from public.properties p where p.id = rooms.property_id and p.status <> 'draft'));
create policy "Admins manage rooms" on public.rooms
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Visitors read photos of published properties" on public.photos
  for select to anon, authenticated
  using (exists (select 1 from public.properties p where p.id = photos.property_id and p.status <> 'draft'));
create policy "Admins manage photos" on public.photos
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- No insert policy on purpose: leads are inserted by the server after the spam checks.
create policy "Admins read leads" on public.leads
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update leads" on public.leads
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete leads" on public.leads
  for delete to authenticated using ((select public.is_admin()));

-- Table privileges, stated explicitly rather than relying on the project's default grants.
-- Row level security above still decides which rows each role sees.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.properties, public.rooms, public.photos to anon, authenticated;
grant insert, update, delete on public.properties, public.rooms, public.photos to authenticated;
grant select, update, delete on public.leads to authenticated;
grant all on public.properties, public.rooms, public.photos, public.leads to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Belt and braces: the public key never touches leads, even if a policy is added by mistake.
revoke all on public.leads from anon;

-- ---------------------------------------------------------------------------------------------
-- Photo storage
-- ---------------------------------------------------------------------------------------------

-- Public bucket: photos are served by URL (through next/image). Listing, uploading, replacing
-- and deleting objects is limited to admins by the policies below.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins list listing photos" on storage.objects
  for select to authenticated using (bucket_id = 'listing-photos' and (select public.is_admin()));
create policy "Admins upload listing photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'listing-photos' and (select public.is_admin()));
create policy "Admins update listing photos" on storage.objects
  for update to authenticated using (bucket_id = 'listing-photos' and (select public.is_admin()));
create policy "Admins delete listing photos" on storage.objects
  for delete to authenticated using (bucket_id = 'listing-photos' and (select public.is_admin()));
