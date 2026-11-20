alter table public.bookings
  add column service_id     uuid references public.services (id) on delete restrict,
  add column cancelled_at   timestamptz,
  add column cancelled_by   public.user_role,
  add column cancel_reason  text check (length(cancel_reason) <= 300);

create index bookings_service_id_idx on public.bookings (service_id);

update public.bookings
set service_id = (select id from public.services order by sort_order limit 1)
where service_id is null;

update public.bookings
set cancelled_at = now(),
    cancelled_by = 'customer'
where status = 'cancelled';

alter table public.bookings
  add constraint bookings_cancel_fields check (
    case when status = 'cancelled'
      then cancelled_at is not null and cancelled_by is not null
      else cancelled_at is null and cancelled_by is null and cancel_reason is null
    end
  );

alter table public.settings
  add column shop_name     text not null default 'Barber Shop' check (length(trim(shop_name)) between 1 and 80),
  add column shop_address  text check (length(shop_address) <= 200),
  add column shop_phone    text check (length(shop_phone) <= 30);

create policy "settings: public read" on public.settings
  for select to anon using (true);

create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_notice  int;
  v_booking public.bookings;
begin
  select cancel_notice_minutes into v_notice from public.settings where id;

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
  if v_booking.starts_at < now() + make_interval(mins => v_notice) then
    raise exception 'TOO_LATE_TO_CHANGE';
  end if;

  update public.bookings
  set status = 'cancelled',
      cancelled_at = now(),
      cancelled_by = 'customer'
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;
