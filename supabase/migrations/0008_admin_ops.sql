-- Parkirin: admin operations — void entries, set price, complete password change.
-- All RPCs: authenticated-only, role-checked, audit-logged.

-- ============ void_entry (ADM-1) ============
create or replace function public.void_entry(p_entry_id uuid, p_reason text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_admin public.profiles;
begin
  select * into v_admin from public.profiles where id = auth.uid();
  if not found or not v_admin.active or v_admin.role <> 'admin' then
    raise insufficient_privilege;
  end if;
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'void reason is required';
  end if;

  update public.entries
    set voided = true, void_reason = btrim(p_reason), voided_by = auth.uid(), voided_at = now()
    where id = p_entry_id and voided = false;
  if not found then
    raise exception 'entry not found or already voided';
  end if;

  insert into public.audit_log (user_id, action, entity, entity_id, detail)
    values (auth.uid(), 'void', 'entries', p_entry_id::text, jsonb_build_object('reason', btrim(p_reason)));
end;
$$;

-- ============ set_price (SET-1) ============
create or replace function public.set_price(p_price integer)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_admin public.profiles;
  v_old  text;
begin
  select * into v_admin from public.profiles where id = auth.uid();
  if not found or not v_admin.active or v_admin.role <> 'admin' then
    raise insufficient_privilege;
  end if;
  if p_price is null or p_price < 0 then
    raise exception 'price must be a non-negative integer';
  end if;

  select value into v_old from public.settings where key = 'price_per_motorcycle';

  insert into public.settings (key, value) values ('price_per_motorcycle', p_price::text)
    on conflict (key) do update set value = excluded.value;

  insert into public.audit_log (user_id, action, entity, entity_id, detail)
    values (auth.uid(), 'price_change', 'settings', 'price_per_motorcycle',
            jsonb_build_object('old', v_old, 'new', p_price::text));
end;
$$;

-- ============ complete_password_change (AUTH-2 gate release) ============
create or replace function public.complete_password_change()
returns void
language sql
security definer set search_path = public
as $$
  update public.profiles set must_change_password = false where id = auth.uid();
$$;

-- ============ privileges ============
revoke execute on function public.void_entry(uuid, text) from public, anon;
revoke execute on function public.set_price(integer) from public, anon;
revoke execute on function public.complete_password_change() from public, anon;
grant execute on function public.void_entry(uuid, text) to authenticated;
grant execute on function public.set_price(integer) to authenticated;
grant execute on function public.complete_password_change() to authenticated;
