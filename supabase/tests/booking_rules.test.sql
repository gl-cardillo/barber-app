begin;
\ir fixtures.psql

select plan(28);

-- booking a slot
select tests.login(:alice);

select lives_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '10:00')),
  'a customer can book a free slot'
);
select is(
  (select count(*)::int from public.bookings where customer_id = :alice and status = 'booked'),
  1, 'the booking is stored as booked'
);
select is(
  (select ends_at - starts_at from public.bookings where customer_id = :alice),
  interval '30 minutes', 'the end time follows the service duration'
);

select tests.login(:bruno);

select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '10:00')),
  'P0001', 'SLOT_UNAVAILABLE', 'the same slot cannot be booked twice'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '10:15')),
  'P0001', 'SLOT_UNAVAILABLE', 'an overlapping slot cannot be booked'
);
select lives_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '10:30')),
  'the slot right after a booking is free'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '18:45')),
  'P0001', 'SLOT_UNAVAILABLE', 'a slot running past closing time is refused'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '11:07')),
  'P0001', 'SLOT_UNAVAILABLE', 'a time off the 15 minute grid is refused'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, now() + interval '30 minutes'),
  'P0001', 'SLOT_UNAVAILABLE', 'a slot inside the minimum notice is refused'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(20, '10:00')),
  'P0001', 'SLOT_UNAVAILABLE', 'a slot beyond the booking window is refused'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :hidden, tests.at(3, '12:00')),
  'P0001', 'SERVICE_UNAVAILABLE', 'a hidden service cannot be booked'
);
select lives_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(4, '10:00')),
  'a second upcoming booking is allowed'
);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(5, '10:00')),
  'P0001', 'TOO_MANY_BOOKINGS', 'the upcoming booking limit applies'
);

select tests.login(:nophone);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(5, '10:00')),
  'P0001', 'PHONE_REQUIRED', 'a customer without a phone cannot book'
);

-- time off
select tests.logout();
insert into public.time_off (starts_at, ends_at, reason) values (tests.at(6, '09:00'), tests.at(6, '13:00'), 'test');
select tests.login(:alice);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(6, '11:00')),
  'P0001', 'SLOT_UNAVAILABLE', 'time off blocks booking'
);
select ok(
  not exists (
    select 1 from public.get_available_slots(:cut, tests.day(6), tests.day(6))
    where slot_start < tests.at(6, '13:00')
  ),
  'time off is left out of the available slots'
);

-- moving and cancelling
select is(
  (select starts_at from public.reschedule_booking(
    (select id from public.bookings where customer_id = :alice), tests.at(3, '09:45'))),
  tests.at(3, '09:45'), 'a customer can move into a time overlapping their own booking'
);

select tests.login(:bruno);
select throws_ok(
  format('select public.cancel_booking(%L)', (select id from public.bookings where customer_id = :alice)),
  'P0001', 'BOOKING_NOT_FOUND', 'a customer cannot cancel someone else''s booking'
);
select is(
  (select count(*)::int from public.bookings),
  2, 'a customer only sees their own bookings'
);

select tests.login(:alice);
select is(
  (select cancelled_by::text from public.cancel_booking((select id from public.bookings where customer_id = :alice))),
  'customer', 'a customer can cancel their own booking'
);

select tests.logout();
insert into public.bookings (customer_id, service_id, starts_at, ends_at)
values (:alice, :cut, now() + interval '30 minutes', now() + interval '60 minutes');
select tests.login(:alice);
select throws_ok(
  format('select public.cancel_booking(%L)', (select id from public.bookings where customer_id = :alice and status = 'booked')),
  'P0001', 'TOO_LATE_TO_CHANGE', 'a booking inside the cancellation notice cannot be cancelled'
);

-- blocking
select tests.login(:barber);
select lives_ok(format('select public.barber_set_customer_blocked(%L, true)', :alice), 'the barber can block a customer');

select tests.login(:alice);
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(7, '10:00')),
  'P0001', 'CUSTOMER_BLOCKED', 'a blocked customer cannot book'
);
select throws_ok(
  format('select public.barber_set_customer_blocked(%L, false)', :alice),
  'P0001', 'NOT_AUTHORIZED', 'a customer cannot unblock themselves'
);

select tests.login(:barber);
select lives_ok(
  format('select public.barber_create_booking(%L, %L, %L)', :cut, tests.at(7, '10:00'), :alice),
  'the barber can still book a blocked customer in'
);

-- permissions
select tests.login(:alice);
select throws_ok(
  format('select public.barber_create_booking(%L, %L, null, %L)', :cut, tests.at(8, '10:00'), 'Walk-in'),
  'P0001', 'NOT_AUTHORIZED', 'a customer cannot use barber functions'
);
select throws_ok(
  format('update public.profiles set role = %L where id = %L', 'barber', :alice),
  '42501', null, 'a customer cannot make themselves barber'
);

select tests.login_anon();
select throws_ok(
  format('select public.book_slot(%L, %L)', :cut, tests.at(3, '15:00')),
  '42501', null, 'signed-out visitors cannot book'
);

select * from finish();
rollback;
