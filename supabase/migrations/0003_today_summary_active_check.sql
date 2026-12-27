-- today_summary must serve only active authenticated users (spec entry-submission)

create or replace function public.today_summary()
returns integer
language plpgsql
stable
security definer set search_path = public
as $$
begin
  if not is_active() then
    return 0;
  end if;
  return count(*)::integer from public.entries
  where voided = false
    and entry_date = (now() at time zone 'asia/jakarta')::date;
end;
$$;
