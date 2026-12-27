-- Parkirin: service_role table grants.
-- Tables were created by the MCP connection role, which does not carry
-- Supabase's default privileges, so service_role (used by Edge Functions
-- with the service-role key) has no implicit grants either.

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
