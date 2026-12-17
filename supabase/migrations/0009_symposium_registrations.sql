-- 0009_symposium_registrations.sql
-- 1. Allow "app" (advanced practice provider: NP/PA) as a member profession.
-- 2. Paid symposium registrations.
--
-- One row per registration attempt. Rows start "pending" and become "paid" only
-- after Stripe confirms payment (webhook, or the confirmation page re-checking
-- Stripe), or immediately for a $0 member ticket. Prices are always computed on
-- the server.
--
-- Staging (Stripe sandbox) and the live site share this database, so every row
-- carries `livemode`; lists, duplicate checks and exports never mix the two.

alter table public.profiles drop constraint profiles_profession_check;
alter table public.profiles add constraint profiles_profession_check
  check (profession in ('md_do','app','nurse','medical_trainee','dietician','social_worker','student'));

create table public.symposium_registrations (
  id                        uuid primary key default gen_random_uuid(),
  event_slug                text not null,
  livemode                  boolean not null,
  status                    text not null default 'pending'
    check (status in ('pending','paid','cancelled','duplicate','refunded')),
  email                     text not null check (email = lower(btrim(email))),
  first_name                text not null,
  last_name                 text not null,
  role                      text not null
    check (role in ('md_do','app','nurse','medical_trainee','dietician','social_worker','student')),
  phone                     text not null,
  city                      text,
  state                     text,
  zip                       text,
  membership_choice         text not null
    check (membership_choice in ('non_member','member','join')),
  ticket_cents              integer not null check (ticket_cents >= 0),
  dues_cents                integer not null default 0 check (dues_cents >= 0),
  user_id                   uuid references auth.users(id) on delete set null,
  stripe_payment_intent_id  text,
  stripe_subscription_id    text,
  paid_at                   timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

comment on table public.symposium_registrations is
  'Symposium registrations. livemode=false rows are sandbox tests from staging. Service-role only.';

-- One PAID registration per person per event. Unpaid attempts may repeat.
create unique index symposium_registrations_one_paid_idx
  on public.symposium_registrations (event_slug, livemode, email)
  where status = 'paid';
create index symposium_registrations_user_idx on public.symposium_registrations (user_id);
create index symposium_registrations_subscription_idx
  on public.symposium_registrations (stripe_subscription_id);

create trigger symposium_registrations_set_updated_at
  before update on public.symposium_registrations
  for each row execute function public.set_updated_at();

-- RLS on with no policies: only server code (service role) can read or write.
alter table public.symposium_registrations enable row level security;
