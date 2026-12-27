-- Parkirin: function privileges hardening.
-- Postgres grants EXECUTE to PUBLIC by default; the RPCs must only be
-- callable by authenticated users (runtime role checks stay as defense
-- in depth inside the functions).

revoke execute on function public.submit_entry(uuid, text, plate_source, timestamptz) from public, anon;
revoke execute on function public.today_summary() from public, anon;
revoke execute on function public.daily_counts(date, date) from public, anon;
revoke execute on function public.entries_by_day(date) from public, anon;

grant execute on function public.submit_entry(uuid, text, plate_source, timestamptz) to authenticated;
grant execute on function public.today_summary() to authenticated;
grant execute on function public.daily_counts(date, date) to authenticated;
grant execute on function public.entries_by_day(date) to authenticated;
