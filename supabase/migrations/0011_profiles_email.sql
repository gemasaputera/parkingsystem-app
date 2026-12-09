-- profiles.email: the account's login email, copied from auth.users at
-- account creation (US-1). Clients cannot read auth.users, so the profile
-- row carries the email for the app to display.

alter table public.profiles add column email text;

-- one email per account
create unique index profiles_email_unique on public.profiles (email);

-- backfill every existing account from its auth record (runs as postgres,
-- which may read the protected auth schema)
update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id;

alter table public.profiles alter column email set not null;
