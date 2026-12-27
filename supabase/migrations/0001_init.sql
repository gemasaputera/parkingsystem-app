-- Parkirin: initial schema, RLS, and RPCs
-- See PRD §9.3 (data model), §9.4 (server functions), §9.6 (RLS)

create type user_role as enum ('admin', 'penjaga');
create type plate_source as enum ('ocr', 'edited', 'manual');

-- ============ profiles ============
create table public.profiles (
  id                   uuid primary key references auth.users(id) on delete cascade,
  username             text unique not null,
  full_name            text not null,
  role                 user_role not null default 'penjaga',
  active               boolean not null default true,
  must_change_password boolean not null default false,
  created_at           timestamptz not null default now()
);

-- ============ entries ============
create table public.entries (
  id               uuid primary key,                    -- client-generated UUID (SYNC-2)
  plate            text not null,                       -- what the attendant saw/confirmed
  plate_normalized text not null,                       -- uppercase, alphanumeric only
  plate_source     plate_source not null default 'ocr',
  captured_at      timestamptz not null,                -- device time
  created_at       timestamptz not null default now(),  -- server time
  entry_date       date generated always as
                     ((captured_at at time zone 'asia/jakarta')::date) stored,
  created_by       uuid not null references public.profiles(id),
  price_snapshot   integer not null,                    -- Rp at entry time
  voided           boolean not null default false,
  void_reason      text,
  voided_by        uuid references public.profiles(id),
  voided_at        timestamptz
);

-- The once-per-day rule, enforced by the database (PRD §9.3)
create unique index one_per_day
  on public.entries (plate_normalized, entry_date)
  where voided = false;

create index entries_by_day_idx on public.entries (entry_date)
  where voided = false;

-- ============ settings ============
create table public.settings (
  key   text primary key,
  value text not null
);

-- ============ audit_log (populated by later slices) ============
create table public.audit_log (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid references public.profiles(id),
  action    text not null,
  entity    text not null,
  entity_id text,
  detail    jsonb,
  at        timestamptz not null default now()
);

-- ============ Helpers (must exist before policies reference them) ============
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active
  );
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and active
  );
$$;

-- ============ Row-level security (PRD §9.6) ============
alter table public.profiles  enable row level security;
alter table public.entries   enable row level security;
alter table public.settings  enable row level security;
alter table public.audit_log enable row level security;

create policy "read own profile"
  on public.profiles for select
  using (auth.uid() = id or is_admin());

create policy "admin updates profiles"
  on public.profiles for update
  using (is_admin());

create policy "attendants read today's entries"
  on public.entries for select
  using (
    is_admin()
    or (
      is_active()
      and entry_date = (now() at time zone 'asia/jakarta')::date
    )
  );

-- No INSERT/UPDATE/DELETE policies on entries for attendants:
-- writes go through submit_entry (security definer) only.
-- Admin void policies arrive with the void slice.

create policy "active users read settings"
  on public.settings for select
  using (is_active());

create policy "admin writes settings"
  on public.settings for all
  using (is_admin());

create policy "admin reads audit_log"
  on public.audit_log for select
  using (is_admin());

-- ============ RPCs (PRD §9.4) ============

-- Idempotent entry intake: created | already_synced | duplicate
create or replace function public.submit_entry(
  p_id           uuid,
  p_plate        text,
  p_plate_source plate_source,
  p_captured_at  timestamptz
)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  v_caller public.profiles;
  v_norm   text;
  v_price  integer;
begin
  select * into v_caller from public.profiles where id = auth.uid();
  if not found or not v_caller.active then
    raise insufficient_privilege;
  end if;

  -- already synced? (idempotent retry)
  if exists (select 1 from public.entries where id = p_id) then
    return 'already_synced';
  end if;

  -- deterministic normalization: uppercase, alphanumeric only
  v_norm := upper(regexp_replace(p_plate, '[^a-zA-Z0-9]', '', 'g'));
  if v_norm = '' then
    raise exception 'plate is empty after normalization';
  end if;

  select value::integer into v_price
    from public.settings where key = 'price_per_motorcycle';
  if v_price is null then
    raise exception 'setting price_per_motorcycle is not configured';
  end if;

  begin
    insert into public.entries
      (id, plate, plate_normalized, plate_source, captured_at, created_by, price_snapshot)
    values
      (p_id, p_plate, v_norm, p_plate_source, p_captured_at, auth.uid(), v_price);
    return 'created';
  exception when unique_violation then
    return 'duplicate';
  end;
end;
$$;

grant execute on function public.submit_entry(uuid, text, plate_source, timestamptz) to authenticated;

-- Shared today count (any active user)
create or replace function public.today_summary()
returns integer
language sql
stable
security definer set search_path = public
as $$
  select count(*)::integer from public.entries
  where voided = false
    and entry_date = (now() at time zone 'asia/jakarta')::date;
$$;

grant execute on function public.today_summary() to authenticated;

-- Stubs used by later admin slices (committed now so the contract is fixed)
create or replace function public.daily_counts(p_from date, p_to date)
returns table (day date, motorcycles bigint, earnings bigint)
language sql stable security definer set search_path = public as $$
  select entry_date as day,
         count(*) as motorcycles,
         sum(price_snapshot)::bigint as earnings
  from public.entries
  where voided = false and entry_date between p_from and p_to
    and is_admin()
  group by entry_date order by entry_date;
$$;

create or replace function public.entries_by_day(p_day date)
returns table (plate text, created_at timestamptz, attendant text)
language sql stable security definer set search_path = public as $$
  select e.plate, e.created_at, p.full_name
  from public.entries e join public.profiles p on p.id = e.created_by
  where e.voided = false and e.entry_date = p_day and is_admin()
  order by e.created_at;
$$;
