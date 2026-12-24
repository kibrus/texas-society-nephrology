-- 0014_symposium_guest_codes.sql
-- Registration codes that make a symposium ticket free:
--   * one code per sponsor / exhibitor (their guests), no seat limit
--   * one code for the host institution (UT/UH San Antonio employees)
--
-- Each registration records how it came in, so staff can tell who paid and who
-- used a code:
--   registration_type  'standard' | 'sponsor' | 'host_institution'
--   guest_of           the sponsor or institution name (null for standard)
--   guest_code         the code that was used (null for standard)
--
-- Staging and the live site share this database, so codes carry `livemode`
-- like everything else: a code made for staging does not work on the live site.

create table public.symposium_guest_codes (
  event_slug  text not null,
  livemode    boolean not null,
  code        text not null check (code = upper(btrim(code)) and code <> ''),
  kind        text not null check (kind in ('sponsor','host_institution')),
  name        text not null check (btrim(name) <> ''),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  primary key (event_slug, livemode, code)
);

comment on table public.symposium_guest_codes is
  'Free-ticket registration codes for the symposium (sponsors, host institution). Set active=false to switch a code off. Service-role only.';

-- RLS on with no policies: only server code (service role) can read or write.
alter table public.symposium_guest_codes enable row level security;

alter table public.symposium_registrations
  add column registration_type text not null default 'standard'
    check (registration_type in ('standard','sponsor','host_institution')),
  add column guest_of   text,
  add column guest_code text;
