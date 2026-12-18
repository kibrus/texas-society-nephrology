-- 0010_drive_archive.sql
-- Tracks which payments and registrations have been saved to Google Drive.
-- drive_saved_at is null = still to save; the daily cron retries those.

alter table public.payments
  add column livemode boolean not null default true,
  add column drive_saved_at timestamptz;

-- Sandbox invoices recorded before this column existed (sandbox account id).
update public.payments set livemode = false
  where stripe_invoice_id like 'in\_%PYvy1X5vY2%';

alter table public.symposium_registrations
  add column drive_saved_at timestamptz;

create table public.drive_files (
  key         text primary key,
  file_id     text not null,
  created_at  timestamptz not null default now()
);

comment on table public.drive_files is
  'Google Drive file/folder ids reserved per logical document, so retries never create duplicates. Service-role only.';

-- RLS on with no policies: only server code (service role) can read or write.
alter table public.drive_files enable row level security;
