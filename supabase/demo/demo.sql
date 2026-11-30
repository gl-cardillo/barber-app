-- demo project only: never run this on the live database.
-- apply after every file in supabase/migrations.

create or replace function public.demo_fill_profile()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.full_name := coalesce(new.full_name, 'Demo visitor');
  new.phone := coalesce(new.phone, '+390000000000');
  return new;
end;
$$;

drop trigger if exists demo_fill_profile on public.profiles;
create trigger demo_fill_profile
  before insert on public.profiles
  for each row execute function public.demo_fill_profile();


create or replace function public.demo_set_role(p_role public.user_role)
returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  update public.profiles set role = p_role where id = auth.uid()
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke execute on function public.demo_set_role(public.user_role) from public, anon;
grant execute on function public.demo_set_role(public.user_role) to authenticated;


create or replace function public.demo_reset()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_tz        text;
  v_today     date;
  v_day       date;
  v_range     record;
  v_cursor    timestamptz;
  v_close     timestamptz;
  v_ends      timestamptz;
  v_service   record;
  v_services  uuid[];
  v_durations int[];
  v_i         int := 0;
  v_pick      int;
  v_status    public.booking_status;
  v_names     text[] := array[
    'Marco Rossi', 'Luca Bianchi', 'Giulia Romano', 'Andrea Ricci', 'Matteo Greco', 'Sofia Conti',
    'Davide Marino', 'Paolo Gallo', 'Simone Costa', 'Elena Fontana', 'Alessio Bruno', 'Chiara Moretti'
  ];
  v_notes     text[] := array['Low fade please', 'Just a trim', 'Same as last time', null, null, null, null];
begin
  delete from auth.users where is_anonymous and created_at < now() - interval '1 day';

  delete from public.bookings where true;
  delete from public.time_off where true;
  delete from public.services where true;
  delete from public.working_hours where true;

  update public.settings
  set shop_name = 'Demo Barbershop',
      shop_address = 'Via Roma 12, Milano',
      shop_phone = '+390212345678',
      booking_window_days = 14,
      min_notice_minutes = 60,
      cancel_notice_minutes = 120,
      max_upcoming_per_customer = 2,
      slot_step_minutes = 15
  where id;

  insert into public.services (name, description, duration_minutes, price_cents, sort_order) values
    ('Haircut',         'Wash, cut and style.',              30, 2000, 1),
    ('Beard trim',      'Shape and line-up.',                20, 1200, 2),
    ('Haircut + beard', 'The full package.',                 45, 2800, 3),
    ('Kids cut',        'Under 12.',                         20, 1500, 4),
    ('Hot towel shave', 'Classic straight razor shave.',     30, 2200, 5);

  insert into public.working_hours (weekday, start_time, end_time)
  select d, t.s, t.e
  from generate_series(2, 5) as d
  cross join (values ('09:00'::time, '13:00'::time), ('14:30'::time, '19:00'::time)) as t(s, e)
  union all
  select 6, '09:00', '17:00';

  select array_agg(id order by sort_order), array_agg(duration_minutes order by sort_order)
  into v_services, v_durations
  from public.services;

  select timezone into v_tz from public.settings where id;
  v_today := (now() at time zone v_tz)::date;

  for v_day in select generate_series(v_today - 7, v_today + 10, interval '1 day')::date loop
    for v_range in
      select start_time, end_time from public.working_hours
      where weekday = extract(dow from v_day)
      order by start_time
    loop
      v_cursor := (v_day + v_range.start_time) at time zone v_tz;
      v_close  := (v_day + v_range.end_time) at time zone v_tz;

      while v_cursor < v_close loop
        v_i := v_i + 1;

        -- leave free time, more of it further ahead
        if v_i % (case when v_day > v_today + 4 then 2 else 4 end) = 0 then
          v_cursor := v_cursor + interval '30 minutes';
          continue;
        end if;

        v_pick := 1 + (v_i * 7) % array_length(v_services, 1);
        v_ends := v_cursor + make_interval(mins => v_durations[v_pick]);
        exit when v_ends > v_close;

        v_status := case
          when v_day < v_today and v_i % 11 = 0 then 'no_show'
          when v_i % 9 = 0 then 'cancelled'
          else 'booked'
        end;

        insert into public.bookings (
          guest_name, guest_phone, service_id, starts_at, ends_at, status, notes,
          cancelled_by, cancelled_at, cancel_reason, created_at
        ) values (
          v_names[1 + v_i % array_length(v_names, 1)],
          '+39333' || lpad((1000000 + v_i * 7919 % 8999999)::text, 7, '0'),
          v_services[v_pick],
          v_cursor,
          v_ends,
          v_status,
          v_notes[1 + v_i % array_length(v_notes, 1)],
          case when v_status = 'cancelled' then (case when v_i % 2 = 0 then 'customer' else 'barber' end)::public.user_role end,
          case when v_status = 'cancelled' then v_cursor - interval '1 day' end,
          case when v_status = 'cancelled' and v_i % 2 = 1 then 'Shop closed early' end,
          v_cursor - interval '3 days'
        );

        v_cursor := v_ends + case when v_i % 5 = 0 then interval '15 minutes' else interval '0 minutes' end;
      end loop;
    end loop;
  end loop;

  insert into public.time_off (starts_at, ends_at, reason)
  select (d + time '15:00') at time zone v_tz, (d + time '16:00') at time zone v_tz, 'Supplier visit'
  from (
    select min(dd)::date as d
    from generate_series(v_today + 2, v_today + 9, interval '1 day') as dd
    where extract(dow from dd) between 2 and 5
  ) as next_weekday;

  -- time off wins over any seeded booking that falls inside it
  delete from public.bookings b
  using public.time_off t
  where tstzrange(b.starts_at, b.ends_at) && tstzrange(t.starts_at, t.ends_at);
end;
$$;

revoke execute on function public.demo_reset() from public, anon, authenticated;


create extension if not exists pg_cron;

select cron.schedule('demo-reset', '0 4 * * *', $$select public.demo_reset()$$);

select public.demo_reset();
