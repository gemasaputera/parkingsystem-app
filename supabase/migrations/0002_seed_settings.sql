-- Parkirin: application settings seed
-- The default admin account is seeded separately (see 0003_seed_admin.sql +
-- a one-time auth.users creation via CLI/dashboard — SQL cannot cleanly
-- insert into auth.users; design.md D4).

insert into public.settings (key, value)
values ('price_per_motorcycle', '3000')
on conflict (key) do nothing;
