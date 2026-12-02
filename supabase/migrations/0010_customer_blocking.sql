alter table public.profiles
  add column blocked_at timestamptz;


create function public.barber_set_customer_blocked(p_customer_id uuid, p_blocked boolean)
returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  update public.profiles
  set blocked_at = case when p_blocked then coalesce(blocked_at, now()) end
  where id = p_customer_id and role = 'customer'
  returning * into v_profile;

  if v_profile.id is null then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;

  return v_profile;
end;
$$;

revoke execute on function public.barber_set_customer_blocked(uuid, boolean) from public, anon;
grant execute on function public.barber_set_customer_blocked(uuid, boolean) to authenticated;


-- covers book_slot and reschedule_booking; the barber can still book a blocked customer in
create function public.check_customer_not_blocked()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.customer_id is not null
     and new.status = 'booked'
     and not public.is_barber()
     and exists (select 1 from public.profiles where id = new.customer_id and blocked_at is not null)
  then
    raise exception 'CUSTOMER_BLOCKED';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_customer_not_blocked() from public, anon, authenticated;

create trigger bookings_customer_not_blocked
  before insert or update of starts_at on public.bookings
  for each row execute function public.check_customer_not_blocked();


drop function public.barber_customers();

create function public.barber_customers()
returns table (
  id            uuid,
  full_name     text,
  phone         text,
  email         text,
  created_at    timestamptz,
  blocked_at    timestamptz,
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
    p.blocked_at,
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
