-- Parkirin: DEV-ONLY test data for UI verification (slice: db-schema + app-foundation).
-- NOT for production. To purge before release:
--   delete from public.entries where created_by = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
--   delete from auth.identities where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
--   delete from auth.users where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
-- (the profiles row cascades from auth.users)

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token, phone_change_token,
  phone_change, is_anonymous,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'danijukir@parkir.local',
  crypt('Penjaga#2026', gen_salt('bf')),
  now(), '', '', '', '', '', '', '', '', false,
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb, now(), now()
where not exists (select 1 from auth.users where email = 'danijukir@parkir.local');

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data,
  last_sign_in_at, created_at, updated_at
)
select gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
from auth.users u
where u.email = 'danijukir@parkir.local'
  and not exists (
    select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email'
  );

insert into public.profiles (id, username, full_name, role, active, must_change_password)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'danijukir', 'Dani Jukir', 'penjaga', true, false)
on conflict (id) do nothing;
