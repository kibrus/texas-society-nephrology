-- 0012_email_change_codes.sql
-- "Change my email": the member proves the new address with an emailed code
-- before anything is switched. Codes are stored hashed. profiles.email itself
-- is server-managed since 0011.
create table public.email_change_codes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  new_email   text not null check (new_email = lower(btrim(new_email))),
  code_hash   text not null,
  sends       integer not null default 1,
  attempts    integer not null default 0,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index email_change_codes_user_idx on public.email_change_codes (user_id, created_at);
comment on table public.email_change_codes is
  'Pending "change my email" requests awaiting the code sent to the new address. Service-role only.';

-- RLS on with no policies: only server code (service role) can read or write.
alter table public.email_change_codes enable row level security;
revoke all on public.email_change_codes from anon, authenticated;
