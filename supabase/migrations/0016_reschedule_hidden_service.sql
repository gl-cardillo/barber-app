create or replace function public.compute_slots(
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
    where id = p_service_id
      and (
        active
        -- a booking can still be moved after its service was hidden
        or exists (select 1 from public.bookings where id = p_exclude_booking and service_id = p_service_id)
      )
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
