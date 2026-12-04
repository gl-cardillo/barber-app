create extension if not exists pg_cron;

create type public.notification_kind as enum (
  'booking_confirmed',
  'booking_moved',
  'booking_cancelled',
  'reminder',
  'barber_new',
  'barber_moved',
  'barber_cancelled'
);

-- outbox read by the email sender with the service role; recipient_id null means the barber
create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  kind          public.notification_kind not null,
  booking_id    uuid references public.bookings (id) on delete cascade,
  recipient_id  uuid references public.profiles (id) on delete cascade,
  payload       jsonb not null,
  dedupe_key    text unique,
  created_at    timestamptz not null default now(),
  attempts      int not null default 0,
  sent_at       timestamptz,
  last_error    text,
  check ((recipient_id is null) = (kind in ('barber_new', 'barber_moved', 'barber_cancelled')))
);

create index notifications_pending_idx on public.notifications (created_at) where sent_at is null;

alter table public.notifications enable row level security;

create function public.booking_notification_payload(b public.bookings, p_old_starts_at timestamptz default null)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'customer_name', coalesce(nullif(trim(p.full_name), ''), nullif(trim(b.guest_name), '')),
    'service_name',  s.name,
    'starts_at',     b.starts_at,
    'ends_at',       b.ends_at,
    'old_starts_at', p_old_starts_at,
    'cancel_reason', b.cancel_reason
  )
  from (select 1) one
  left join public.profiles p on p.id = b.customer_id
  left join public.services s on s.id = b.service_id;
$$;

create function public.enqueue_booking_notifications()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_by_barber boolean := public.is_barber();
begin
  -- seeding and maintenance scripts run without a user and send nothing
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'booked' then
      return new;
    end if;
    if new.customer_id is not null then
      insert into public.notifications (kind, booking_id, recipient_id, payload)
      values ('booking_confirmed', new.id, new.customer_id, public.booking_notification_payload(new));
    end if;
    if not v_by_barber then
      insert into public.notifications (kind, booking_id, payload)
      values ('barber_new', new.id, public.booking_notification_payload(new));
    end if;

  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    if new.cancelled_by = 'barber' and new.customer_id is not null then
      insert into public.notifications (kind, booking_id, recipient_id, payload)
      values ('booking_cancelled', new.id, new.customer_id, public.booking_notification_payload(new));
    elsif new.cancelled_by = 'customer' then
      insert into public.notifications (kind, booking_id, payload)
      values ('barber_cancelled', new.id, public.booking_notification_payload(new));
    end if;

  elsif new.status = 'booked' and new.starts_at <> old.starts_at then
    if new.customer_id is not null then
      insert into public.notifications (kind, booking_id, recipient_id, payload)
      values ('booking_moved', new.id, new.customer_id, public.booking_notification_payload(new, old.starts_at));
    end if;
    if not v_by_barber then
      insert into public.notifications (kind, booking_id, payload)
      values ('barber_moved', new.id, public.booking_notification_payload(new, old.starts_at));
    end if;
  end if;

  return new;
end;
$$;

create trigger bookings_enqueue_notifications
  after insert or update of starts_at, status on public.bookings
  for each row execute function public.enqueue_booking_notifications();

-- bookings made less than a day ahead already got their confirmation, so they get no reminder
create function public.enqueue_reminders()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int;
begin
  insert into public.notifications (kind, booking_id, recipient_id, payload, dedupe_key)
  select 'reminder', b.id, b.customer_id, public.booking_notification_payload(b),
         'reminder:' || b.id || ':' || extract(epoch from b.starts_at)::bigint
  from public.bookings b
  where b.status = 'booked'
    and b.customer_id is not null
    and b.starts_at > now()
    and b.starts_at <= now() + interval '24 hours'
    and b.starts_at - b.created_at >= interval '24 hours'
  on conflict (dedupe_key) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.booking_notification_payload(public.bookings, timestamptz) from public, anon, authenticated;
revoke execute on function public.enqueue_booking_notifications() from public, anon, authenticated;
revoke execute on function public.enqueue_reminders() from public, anon, authenticated;

select cron.schedule('enqueue-reminders', '*/15 * * * *', 'select public.enqueue_reminders()');
