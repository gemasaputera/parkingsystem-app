-- Parkirin: seed the default admin account (PRD AUTH-2).
--
-- Deviation from design.md D4 (CLI/dashboard): no Supabase access token is
-- available on this machine, so the auth.users row is created by SQL, the
-- same supported-tables path GoTrue reads for password grants.
-- IMPORTANT: GoTrue cannot authenticate rows whose token columns are NULL
-- (they are "nullable" in SQL but not in the Go reader) — every token
-- column must be inserted as ''.
-- Password below is the initial one and must be changed on first login
-- (must_change_password = true enforces the gate in the app).

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token, phone_change_token,
  phone_change, phone, is_anonymous,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select
  gen_random_uuid(),
  -- hosted GoTrue filters users by the zero-UUID instance_id
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'adminparkir@mail.com',
  crypt('AdminParkir#2026', gen_salt('bf')),
  now(),
  '', '', '', '', '', '', '', '', '',
  false,
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(), now()
where not exists (
  select 1 from auth.users where email = 'adminparkir@mail.com'
);

-- GoTrue requires an identities row for password login
insert into auth.identities (
  id, user_id, provider_id, provider, identity_data,
  last_sign_in_at, created_at, updated_at
)
select gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
from auth.users u
where u.email = 'adminparkir@mail.com'
  and not exists (
    select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email'
  );

insert into public.profiles (id, username, full_name, role, active, must_change_password)
select id, 'adminparkir', 'Admin Parkir', 'admin', true, true
from auth.users where email = 'adminparkir@mail.com'
on conflict (id) do nothing;
