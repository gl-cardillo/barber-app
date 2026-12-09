begin;
\ir fixtures.psql

select plan(19);

create function tests.queued(p_kind text)
returns int
language sql
security definer
as $$
  select count(*)::int from public.notifications where kind::text = p_kind;
$$;
grant execute on function tests.queued(text) to authenticated;

create function tests.last_payload(p_kind text)
returns jsonb
language sql
security definer
as $$
  select payload from public.notifications where kind::text = p_kind order by created_at desc, id limit 1;
$$;
grant execute on function tests.last_payload(text) to authenticated;

-- customer actions alert the barber and confirm to the customer
select tests.login(:alice);
select public.book_slot(:cut, tests.at(3, '10:00'));

select is(tests.queued('booking_confirmed'), 1, 'booking confirms to the customer');
select is(tests.queued('barber_new'), 1, 'booking alerts the barber');
select is(
  (select count(*)::int from public.notifications),
  0, 'customers cannot read the notification queue'
);
select throws_ok('select public.claim_notifications(10)', '42501', null, 'customers cannot claim notifications');

select public.reschedule_booking((select id from public.bookings where customer_id = :alice), tests.at(3, '11:00'));
select is(tests.queued('barber_moved'), 1, 'a customer move alerts the barber');
select is(tests.queued('booking_moved'), 1, 'a customer move is confirmed to the customer');

-- barber actions only email the customer
select tests.login(:barber);
select public.barber_move_booking((select id from public.bookings where customer_id = :alice), tests.at(3, '12:00'));
select is(tests.queued('booking_moved'), 2, 'a barber move emails the customer');
select is(tests.queued('barber_moved'), 1, 'a barber move does not alert the barber');
select ok(
  tests.last_payload('booking_moved')->>'old_starts_at' is not null,
  'a move carries the previous time'
);

select public.barber_cancel_booking((select id from public.bookings where customer_id = :alice), 'Closed today');
select is(
  tests.last_payload('booking_cancelled')->>'cancel_reason',
  'Closed today', 'a barber cancellation emails the customer with the reason'
);

select public.barber_create_booking(:cut, tests.at(4, '10:00'), null, 'Walk-in');
select is(
  tests.queued('booking_confirmed') + tests.queued('barber_new'),
  2, 'guest bookings send nothing'
);

-- changes made without a user send nothing
select tests.logout();
delete from public.notifications;
insert into public.bookings (customer_id, service_id, starts_at, ends_at, created_at)
values (:bruno, :cut, now() + interval '20 hours', now() + interval '20 hours 30 minutes', now() - interval '3 days');
select is((select count(*)::int from public.notifications), 0, 'scripts without a user queue nothing');

-- reminders
select is(public.enqueue_reminders(), 1, 'a reminder is queued for tomorrow''s booking');
select is(public.enqueue_reminders(), 0, 'the reminder is queued only once');

insert into public.bookings (customer_id, service_id, starts_at, ends_at)
values (:alice, :cut, now() + interval '22 hours', now() + interval '22 hours 30 minutes');
select is(public.enqueue_reminders(), 0, 'bookings made less than a day ahead get no reminder');

-- hidden services stay usable for existing bookings
select tests.login(:barber);
update public.services set active = true where id = :hidden;
select tests.login(:bruno);
select public.book_slot(:hidden, tests.at(5, '10:00'));
select tests.login(:barber);
update public.services set active = false where id = :hidden;

select tests.login(:bruno);
select is(
  (select s.name from public.bookings b join public.services s on s.id = b.service_id where b.service_id = :hidden),
  'Hidden cut', 'a customer still sees the name of a hidden service they booked'
);
select ok(
  exists (select 1 from public.get_available_slots(:hidden, tests.day(5), tests.day(6),
    (select id from public.bookings where service_id = :hidden))),
  'a customer can still move a booking of a hidden service'
);

select tests.login(:alice);
select is(
  (select count(*)::int from public.get_available_slots(:hidden, tests.day(5), tests.day(6),
    (select id from public.bookings where service_id = :hidden))),
  0, 'another customer cannot use someone else''s booking to see hidden times'
);

-- preferences
select throws_ok(
  format('update public.profiles set language = %L where id = %L', 'fr', :alice),
  '23514', null, 'only supported languages can be saved'
);

select * from finish();
rollback;
