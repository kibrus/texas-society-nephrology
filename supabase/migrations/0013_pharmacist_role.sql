-- Adds "pharmacist" (PharmD) as a role for members and symposium registrations.

alter table public.profiles drop constraint profiles_profession_check;
alter table public.profiles add constraint profiles_profession_check
  check (profession in ('md_do','app','nurse','pharmacist','medical_trainee','dietician','social_worker','student'));

alter table public.symposium_registrations drop constraint symposium_registrations_role_check;
alter table public.symposium_registrations add constraint symposium_registrations_role_check
  check (role in ('md_do','app','nurse','pharmacist','medical_trainee','dietician','social_worker','student'));
