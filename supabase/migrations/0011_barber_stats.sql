create function public.barber_stats(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz     text;
  v_result jsonb;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select timezone into v_tz from public.settings where id;

  with b as (
    select
      bk.*,
      s.name as service_name,
      coalesce(s.price_cents, 0) as price_cents,
      bk.status = 'completed' or (bk.status = 'booked' and bk.ends_at <= now()) as done,
      bk.status = 'booked' and bk.ends_at > now() as upcoming,
      bk.starts_at at time zone v_tz as local_start
    from public.bookings bk
    left join public.services s on s.id = bk.service_id
    where bk.starts_at >= p_from and bk.starts_at < p_to
  )
  select jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'done',                 count(*) filter (where done),
        'upcoming',             count(*) filter (where upcoming),
        'no_shows',             count(*) filter (where status = 'no_show'),
        'cancelled_customer',   count(*) filter (where status = 'cancelled' and cancelled_by = 'customer'),
        'cancelled_barber',     count(*) filter (where status = 'cancelled' and cancelled_by = 'barber'),
        'revenue_cents',        coalesce(sum(price_cents) filter (where done), 0),
        'new_customers',        (
          select count(*) from public.profiles p
          where p.role = 'customer' and p.created_at >= p_from and p.created_at < p_to
        )
      )
      from b
    ),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'count', n) order by day)
      from (
        select local_start::date as day, count(*) as n
        from b where done or upcoming or status = 'no_show'
        group by 1
      ) d
    ), '[]'::jsonb),
    'by_slot', coalesce((
      select jsonb_agg(jsonb_build_object('weekday', weekday, 'hour', hour, 'count', n))
      from (
        select extract(dow from local_start)::int as weekday, extract(hour from local_start)::int as hour, count(*) as n
        from b where done or upcoming or status = 'no_show'
        group by 1, 2
      ) h
    ), '[]'::jsonb),
    'by_service', coalesce((
      select jsonb_agg(jsonb_build_object('name', name, 'count', n, 'revenue_cents', revenue) order by n desc, name)
      from (
        select coalesce(service_name, '') as name, count(*) as n, sum(price_cents) as revenue
        from b where done
        group by 1
      ) s
    ), '[]'::jsonb)
  )
  into v_result;

  return v_result;
end;
$$;

revoke execute on function public.barber_stats(timestamptz, timestamptz) from public, anon;
grant execute on function public.barber_stats(timestamptz, timestamptz) to authenticated;
