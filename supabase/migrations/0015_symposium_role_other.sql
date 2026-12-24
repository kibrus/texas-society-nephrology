-- Code guests (sponsor guests, host institution) can pick "Not listed" as their
-- role and type their own. The typed text is kept in role_other.

alter table public.symposium_registrations add column role_other text;

alter table public.symposium_registrations drop constraint symposium_registrations_role_check;
alter table public.symposium_registrations add constraint symposium_registrations_role_check
  check (role in ('md_do','app','nurse','pharmacist','medical_trainee','dietician','social_worker','student','other'));

-- "other" is only for code guests, and always comes with the typed role.
alter table public.symposium_registrations add constraint symposium_registrations_role_other_check
  check (
    (role <> 'other' and role_other is null)
    or (role = 'other' and registration_type <> 'standard' and length(btrim(role_other)) > 0)
  );
