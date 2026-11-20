alter table public.bookings
  alter column service_id set not null,
  add constraint bookings_notes_length check (length(notes) <= 500);

alter table public.settings rename column slot_minutes to slot_step_minutes;
alter table public.settings alter column slot_step_minutes set default 15;
update public.settings set slot_step_minutes = 15;

drop function public.reschedule_booking(uuid, timestamptz);
drop function public.book_slot(timestamptz, text);
drop function public.get_available_slots(date);


create function public.compute_slots(
  p_service_id       uuid,
  p_from             date,
  p_to               date,
  p_exclude_booking  uuid default null
)
returns table (slot_start timestamptz, slot_end timestamptz)
language sql stable security definer set search_path = ''
as $$
  with s as (
    select * from public.settings where id
  ),
  svc as (
    select make_interval(mins => duration_minutes) as duration
    from public.services
    where id = p_service_id and active
  ),
  today as (
    select (now() at time zone s.timezone)::date as d from s
  ),
  days as (
    select gs::date as d
    from s, today, generate_series(
      greatest(p_from, today.d),
      least(p_to, today.d + s.booking_window_days),
      interval '1 day'
    ) as gs
  ),
  ranges as (
    select (days.d + wh.start_time) at time zone s.timezone as open_at,
           (days.d + wh.end_time)   at time zone s.timezone as close_at
    from days
    cross join s
    join public.working_hours wh on wh.weekday = extract(dow from days.d)
  ),
  busy as (
    select tstzrange(b.starts_at, b.ends_at) as r, b.ends_at as free_from
    from public.bookings b
    where b.status = 'booked'
      and b.ends_at > now()
      and b.id is distinct from p_exclude_booking
    union all
    select tstzrange(t.starts_at, t.ends_at), t.ends_at
    from public.time_off t
    where t.ends_at > now()
  ),
  candidates as (
    select gs as slot_start, r.close_at
    from ranges r
    cross join s
    cross join lateral generate_series(r.open_at, r.close_at, make_interval(mins => s.slot_step_minutes)) as gs
    union
    -- also offer the moment something ends, so mixed durations leave no gaps
    select busy.free_from, r.close_at
    from busy
    join ranges r on busy.free_from >= r.open_at and busy.free_from < r.close_at
  )
  select c.slot_start, c.slot_start + svc.duration
  from candidates c
  cross join svc
  cross join s
  where c.slot_start + svc.duration <= c.close_at
    and c.slot_start >= now() + make_interval(mins => s.min_notice_minutes)
    and not exists (
      select 1 from busy
      where busy.r && tstzrange(c.slot_start, c.slot_start + svc.duration)
    )
  order by 1;
$$;

create function public.get_available_slots(p_service_id uuid, p_from date, p_to date)
returns table (slot_start timestamptz, slot_end timestamptz)
language sql stable security definer set search_path = ''
as $$
  select * from public.compute_slots(p_service_id, p_from, p_to);
$$;


create function public.book_slot(p_service_id uuid, p_starts_at timestamptz, p_notes text default null)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_settings public.settings;
  v_day      date;
  v_slot_end timestamptz;
  v_booking  public.bookings;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_uid and coalesce(trim(phone), '') <> ''
  ) then
    raise exception 'PHONE_REQUIRED';
  end if;

  if not exists (
    select 1 from public.services
    where id = p_service_id and active
  ) then
    raise exception 'SERVICE_UNAVAILABLE';
  end if;

  select * into v_settings from public.settings where id;
  v_day := (p_starts_at at time zone v_settings.timezone)::date;

  select a.slot_end into v_slot_end
  from public.compute_slots(p_service_id, v_day, v_day) a
  where a.slot_start = p_starts_at;

  if v_slot_end is null then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  if (
    select count(*) from public.bookings
    where customer_id = v_uid and status = 'booked' and starts_at > now()
  ) >= v_settings.max_upcoming_per_customer then
    raise exception 'TOO_MANY_BOOKINGS';
  end if;

  insert into public.bookings (customer_id, service_id, starts_at, ends_at, notes)
  values (v_uid, p_service_id, p_starts_at, v_slot_end, nullif(trim(p_notes), ''))
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;

create function public.reschedule_booking(p_booking_id uuid, p_new_starts_at timestamptz)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_settings public.settings;
  v_booking  public.bookings;
  v_day      date;
  v_slot_end timestamptz;
begin
  select * into v_settings from public.settings where id;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and customer_id = auth.uid()
  for update;

  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if v_booking.status <> 'booked' then
    raise exception 'BOOKING_NOT_ACTIVE';
  end if;
  if v_booking.starts_at < now() + make_interval(mins => v_settings.cancel_notice_minutes) then
    raise exception 'TOO_LATE_TO_CHANGE';
  end if;

  v_day := (p_new_starts_at at time zone v_settings.timezone)::date;

  select a.slot_end into v_slot_end
  from public.compute_slots(v_booking.service_id, v_day, v_day, v_booking.id) a
  where a.slot_start = p_new_starts_at;

  if v_slot_end is null then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  update public.bookings
  set starts_at = p_new_starts_at,
      ends_at = v_slot_end
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end;
$$;


revoke execute on function public.compute_slots(uuid, date, date, uuid)      from public, anon, authenticated;
revoke execute on function public.get_available_slots(uuid, date, date)      from public, anon;
revoke execute on function public.book_slot(uuid, timestamptz, text)         from public, anon;
revoke execute on function public.reschedule_booking(uuid, timestamptz)      from public, anon;

grant execute on function public.get_available_slots(uuid, date, date)       to authenticated;
grant execute on function public.book_slot(uuid, timestamptz, text)          to authenticated;
grant execute on function public.reschedule_booking(uuid, timestamptz)       to authenticated;
