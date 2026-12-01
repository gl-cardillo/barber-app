create function public.barber_customers()
returns table (
  id            uuid,
  full_name     text,
  phone         text,
  email         text,
  created_at    timestamptz,
  visits        int,
  no_shows      int,
  cancellations int,
  last_visit    timestamptz,
  next_booking  timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  return query
  select
    p.id,
    p.full_name,
    p.phone,
    p.email,
    p.created_at,
    count(*) filter (where b.status = 'completed' or (b.status = 'booked' and b.ends_at <= now()))::int,
    count(*) filter (where b.status = 'no_show')::int,
    count(*) filter (where b.status = 'cancelled' and b.cancelled_by = 'customer')::int,
    max(b.starts_at) filter (where b.status = 'completed' or (b.status = 'booked' and b.ends_at <= now())),
    min(b.starts_at) filter (where b.status = 'booked' and b.starts_at > now())
  from public.profiles p
  left join public.bookings b on b.customer_id = p.id
  where p.role = 'customer'
  group by p.id
  order by lower(coalesce(p.full_name, p.email, ''));
end;
$$;

revoke execute on function public.barber_customers() from public, anon;
grant execute on function public.barber_customers() to authenticated;
