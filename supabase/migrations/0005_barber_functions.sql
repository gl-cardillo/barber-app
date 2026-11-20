drop policy "bookings: barber insert" on public.bookings;
drop policy "bookings: barber update" on public.bookings;
drop policy "bookings: barber delete" on public.bookings;


create function public.barber_create_booking(
  p_service_id   uuid,
  p_starts_at    timestamptz,
  p_customer_id  uuid default null,
  p_guest_name   text default null,
  p_guest_phone  text default null,
  p_notes        text default null
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_duration int;
  v_booking  public.bookings;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select duration_minutes into v_duration
  from public.services
  where id = p_service_id;

  if v_duration is null then
    raise exception 'SERVICE_UNAVAILABLE';
  end if;

  if p_customer_id is null and coalesce(trim(p_guest_name), '') = '' then
    raise exception 'GUEST_NAME_REQUIRED';
  end if;

  insert into public.bookings (customer_id, guest_name, guest_phone, service_id, starts_at, ends_at, notes)
  values (
    p_customer_id,
    case when p_customer_id is null then trim(p_guest_name) end,
    case when p_customer_id is null then nullif(trim(p_guest_phone), '') end,
    p_service_id,
    p_starts_at,
    p_starts_at + make_interval(mins => v_duration),
    nullif(trim(p_notes), '')
  )
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;

create function public.barber_move_booking(
  p_booking_id     uuid,
  p_new_starts_at  timestamptz,
  p_service_id     uuid default null
)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking  public.bookings;
  v_duration int;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if v_booking.status <> 'booked' then
    raise exception 'BOOKING_NOT_ACTIVE';
  end if;

  select duration_minutes into v_duration
  from public.services
  where id = coalesce(p_service_id, v_booking.service_id);

  if v_duration is null then
    raise exception 'SERVICE_UNAVAILABLE';
  end if;

  update public.bookings
  set service_id = coalesce(p_service_id, v_booking.service_id),
      starts_at = p_new_starts_at,
      ends_at = p_new_starts_at + make_interval(mins => v_duration)
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;

create function public.barber_cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking public.bookings;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if v_booking.status <> 'booked' then
    raise exception 'BOOKING_NOT_ACTIVE';
  end if;

  update public.bookings
  set status = 'cancelled',
      cancelled_at = now(),
      cancelled_by = 'barber',
      cancel_reason = nullif(trim(p_reason), '')
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

create function public.barber_set_no_show(p_booking_id uuid, p_no_show boolean)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking public.bookings;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if v_booking.status not in ('booked', 'no_show') then
    raise exception 'BOOKING_NOT_ACTIVE';
  end if;
  if v_booking.starts_at > now() then
    raise exception 'BOOKING_NOT_STARTED';
  end if;

  update public.bookings
  set status = case when p_no_show then 'no_show'::public.booking_status else 'booked'::public.booking_status end
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;


revoke execute on function public.barber_create_booking(uuid, timestamptz, uuid, text, text, text) from public, anon;
revoke execute on function public.barber_move_booking(uuid, timestamptz, uuid)                      from public, anon;
revoke execute on function public.barber_cancel_booking(uuid, text)                                 from public, anon;
revoke execute on function public.barber_set_no_show(uuid, boolean)                                 from public, anon;

grant execute on function public.barber_create_booking(uuid, timestamptz, uuid, text, text, text)  to authenticated;
grant execute on function public.barber_move_booking(uuid, timestamptz, uuid)                       to authenticated;
grant execute on function public.barber_cancel_booking(uuid, text)                                  to authenticated;
grant execute on function public.barber_set_no_show(uuid, boolean)                                  to authenticated;
