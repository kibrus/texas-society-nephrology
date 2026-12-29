-- A third kind of registration code: a general complimentary code TSN can give
-- to anyone (not tied to a sponsor or the host institution).
--   kind / registration_type  adds 'guest'

alter table public.symposium_guest_codes
  drop constraint symposium_guest_codes_kind_check,
  add constraint symposium_guest_codes_kind_check
    check (kind in ('sponsor','host_institution','guest'));

alter table public.symposium_registrations
  drop constraint symposium_registrations_registration_type_check,
  add constraint symposium_registrations_registration_type_check
    check (registration_type in ('standard','sponsor','host_institution','guest'));
