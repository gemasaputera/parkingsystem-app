-- Parkirin: entries_by_day must include the entry id so the admin can void it.

create or replace function public.entries_by_day(p_day date)
returns table (id uuid, plate text, created_at timestamptz, attendant text)
language sql stable security definer set search_path = public as $$
  select e.id, e.plate, e.created_at, p.full_name
  from public.entries e join public.profiles p on p.id = e.created_by
  where e.voided = false and e.entry_date = p_day and is_admin()
  order by e.created_at;
$$;
