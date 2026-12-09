-- Parkirin: table privileges for anon/authenticated roles.
-- The schema was created by the MCP connection role, which does not carry
-- Supabase's ALTER DEFAULT PRIVILEGES, so explicit grants are required.

grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant select on public.entries to anon, authenticated;
grant select on public.settings to anon, authenticated;
grant select on public.audit_log to authenticated;

-- Direct INSERT/UPDATE/DELETE on entries is intentionally not granted:
-- all writes go through submit_entry (security definer) and admin flows.
