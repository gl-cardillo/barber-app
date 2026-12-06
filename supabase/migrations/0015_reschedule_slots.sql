drop function public.get_available_slots(uuid, date, date);

-- when moving a booking its own time counts as free, but only for its customer or the barber
create function public.get_available_slots(
  p_service_id       uuid,
  p_from             date,
  p_to               date,
  p_exclude_booking  uuid default null
)
returns table (slot_start timestamptz, slot_end timestamptz)
language sql stable security definer set search_path = ''
as $$
  with own as (
    select b.id, b.starts_at
    from public.bookings b
    where b.id = p_exclude_booking
      and b.status = 'booked'
      and (b.customer_id = auth.uid() or public.is_barber())
  )
  select c.slot_start, c.slot_end
  from public.compute_slots(p_service_id, p_from, p_to, (select id from own)) c
  where c.slot_start is distinct from (select starts_at from own);
$$;

revoke execute on function public.get_available_slots(uuid, date, date, uuid) from public, anon;
grant execute on function public.get_available_slots(uuid, date, date, uuid) to authenticated;
