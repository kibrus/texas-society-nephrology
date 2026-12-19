-- 0011_membership_livemode_email_codes.sql
-- 1. Test/real marker on memberships.
-- 2. Members can no longer change the email on their own profile.
-- 3. Emailed codes that prove someone owns a member email before they get the
--    member ticket price.

-- ---------------------------------------------------------------------------
-- 1. profiles.livemode
-- ---------------------------------------------------------------------------
-- Staging (Stripe sandbox) and the live site share this database. Each site
-- only recognises memberships of its own mode: livemode = true was paid for
-- with real money, false is a sandbox test from staging.
--
-- The default is true because the only code that does not set the column is the
-- older build still running on the live site. Server code sets it explicitly.
alter table public.profiles add column livemode boolean not null default true;

comment on column public.profiles.livemode is
  'true = real membership (live Stripe). false = sandbox test from staging. Each site only recognises its own mode.';

-- Existing rows: every test account is an admin+...@ address with no real payment.
update public.profiles p
set livemode = false
where p.email ilike 'admin+%@txsocietyofnephrology.org'
  and not exists (
    select 1 from public.payments pay where pay.profile_id = p.id and pay.livemode
  );

-- ---------------------------------------------------------------------------
-- 2. profiles.email is server-managed
-- ---------------------------------------------------------------------------
revoke update (email) on public.profiles from authenticated;
create unique index profiles_email_lower_idx on public.profiles (lower(email));

-- ---------------------------------------------------------------------------
-- 3. symposium_email_codes
-- ---------------------------------------------------------------------------
-- One row per "I'm already a TSN member" registration that still has to prove
-- the email. Holds the validated form until the code is entered; the real
-- registration row is only created after that. Codes are stored hashed.
create table public.symposium_email_codes (
  id          uuid primary key default gen_random_uuid(),
  livemode    boolean not null,
  email       text not null check (email = lower(btrim(email))),
  details     jsonb not null,
  code_hash   text not null,
  sends       integer not null default 1,
  attempts    integer not null default 0,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index symposium_email_codes_email_idx
  on public.symposium_email_codes (email, created_at);

comment on table public.symposium_email_codes is
  'Pending member-rate symposium registrations awaiting an emailed code. Service-role only.';

-- RLS on with no policies: only server code (service role) can read or write.
alter table public.symposium_email_codes enable row level security;
revoke all on public.symposium_email_codes from anon, authenticated;
