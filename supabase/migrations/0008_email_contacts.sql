-- 0008_email_contacts.sql
-- Mailing list for TSN announcement emails (member + non-member audiences).
--
-- One row per email address. `audience` says whether the person is currently a
-- TSN member; it is kept in sync automatically from public.profiles by the
-- trigger below (the daily cron already flips lapsed memberships to "expired",
-- which fires the trigger and moves the contact to non_member).
-- `subscribed` is the person's email opt-in; unsubscribing never changes
-- membership, and membership changes never re-subscribe someone who opted out.
--
-- Written only by the service role (RLS on, no policies): the footer subscribe
-- endpoint, the unsubscribe endpoint, and the campaign send script.

create table public.email_contacts (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique check (email = lower(btrim(email))),
  first_name         text,
  last_name          text,
  audience           text not null default 'non_member'
    check (audience in ('member','non_member')),
  subscribed         boolean not null default true,
  subscribed_at      timestamptz default now(),
  unsubscribed_at    timestamptz,
  is_test            boolean not null default false,
  source             text not null default 'manual'
    check (source in ('csv_import','website_form','membership','manual')),
  profile_id         uuid references public.profiles(id) on delete set null,
  unsubscribe_token  uuid not null unique default gen_random_uuid(),
  last_emailed_at    timestamptz,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on table public.email_contacts is
  'TSN mailing list. audience is synced from profiles (member/non_member); subscribed is the email opt-in. Service-role only.';

create index email_contacts_profile_id_idx on public.email_contacts (profile_id);
create index email_contacts_audience_idx on public.email_contacts (audience, subscribed);

create trigger email_contacts_set_updated_at
  before update on public.email_contacts
  for each row execute function public.set_updated_at();

alter table public.email_contacts enable row level security;

-- Membership -> mailing list sync ------------------------------------------
-- Active member (status active and dues not lapsed): add or mark as member.
-- Anyone else: if they are already on the list, mark as non_member. We do NOT
-- add pending/unpaid signups to the list (they never opted in to email).
create or replace function public.sync_email_contact_from_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_member boolean := new.membership_status = 'active'
    and (new.dues_paid_until is null or new.dues_paid_until >= current_date);
  addr text := lower(btrim(new.email));
begin
  if is_member then
    insert into public.email_contacts
      (email, first_name, last_name, audience, profile_id, source)
    values
      (addr, new.first_name, new.last_name, 'member', new.id, 'membership')
    on conflict (email) do update
      set audience   = 'member',
          profile_id = excluded.profile_id,
          first_name = coalesce(public.email_contacts.first_name, excluded.first_name),
          last_name  = coalesce(public.email_contacts.last_name, excluded.last_name);
  else
    update public.email_contacts
       set audience = 'non_member'
     where (profile_id = new.id or email = addr)
       and audience <> 'non_member';
  end if;
  return new;
end;
$$;

revoke execute on function public.sync_email_contact_from_profile() from public, anon, authenticated;

create trigger profiles_sync_email_contact
  after insert or update of email, membership_status, dues_paid_until, first_name, last_name
  on public.profiles
  for each row execute function public.sync_email_contact_from_profile();

-- Backfill current active members.
insert into public.email_contacts (email, first_name, last_name, audience, profile_id, source)
select lower(btrim(p.email)), p.first_name, p.last_name, 'member', p.id, 'membership'
  from public.profiles p
 where p.membership_status = 'active'
   and (p.dues_paid_until is null or p.dues_paid_until >= current_date)
on conflict (email) do update
  set audience = 'member', profile_id = excluded.profile_id;
