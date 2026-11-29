create policy "settings: public read" on public.settings
  for select to anon using (true);

grant select on public.settings to anon;


create function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if exists (select 1 from public.profiles where id = v_user_id and role = 'barber') then
    raise exception 'NOT_AUTHORIZED';
  end if;

  update public.bookings
  set status = 'cancelled',
      cancelled_by = 'customer',
      cancelled_at = now()
  where customer_id = v_user_id
    and status = 'booked'
    and starts_at > now();

  -- history stays for the shop, without anything that identifies the customer
  update public.bookings
  set customer_id = null,
      guest_name = '',
      guest_phone = null,
      notes = null
  where customer_id = v_user_id;

  delete from auth.users where id = v_user_id;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
