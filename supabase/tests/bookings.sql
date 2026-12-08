begin;

select plan(26);

create temporary table booking_test_state (
  test_date date,
  first_id uuid,
  combo_id uuid
) on commit drop;

insert into booking_test_state (test_date)
select candidate::date
from generate_series(
  (now() at time zone 'America/Sao_Paulo')::date + 15,
  (now() at time zone 'America/Sao_Paulo')::date + 21,
  interval '1 day'
) as days(candidate)
where extract(isodow from candidate) between 1 and 5
limit 1;

select is(
  (select count(*) from public.get_available_booking_slots(test_date, 'cabelo')
   where slot in ('09:00', '17:30')),
  2::bigint,
  'hair and beard slots include opening and the last half-hour'
) from booking_test_state;

select ok(
  not exists (
    select 1
    from booking_test_state s,
      public.get_available_booking_slots(s.test_date, 'combo-completo') slots
    where slots.slot = '17:30'
  ),
  'a 60-minute service cannot start at 17:30'
);

select is(
  (select count(*)
   from booking_test_state s,
     public.get_available_booking_slots(
       s.test_date + (6 - extract(isodow from s.test_date)::integer),
       'cabelo'
     )),
  0::bigint,
  'availability is empty on Saturday'
);

select lives_ok(
  $$update booking_test_state
    set first_id = public.reserve_booking(
      'Booking Test', '11999999999', 'cabelo', test_date, '09:00', null
    )$$,
  'a valid booking can be reserved'
);

select is(
  (select b.status from public.bookings b, booking_test_state s where b.id = s.first_id),
  'pending',
  'new bookings are immediately pending'
);

select is(
  (select slots.available
   from booking_test_state s,
     public.get_booking_slots(s.test_date, 'cabelo') slots
   where slots.slot = '09:00'),
  false,
  'the slot list marks pending reservations as unavailable'
);

select is(
  (select slots.available
   from booking_test_state s,
     public.get_booking_slots(s.test_date, 'cabelo') slots
   where slots.slot = '09:30'),
  true,
  'the slot list marks unreserved times as available'
);

select ok(
  not exists (
    select 1 from booking_test_state s,
      public.get_available_booking_slots(s.test_date, 'cabelo') slots
    where slots.slot = '09:00'
  ),
  'a pending reservation removes its start time from availability'
);

select ok(
  exists (
    select 1 from booking_test_state s,
      public.get_available_booking_slots(s.test_date, 'cabelo') slots
    where slots.slot = '09:30'
  ),
  'a neighboring non-overlapping slot remains available'
);

select throws_ok(
  $$select public.reserve_booking(
    'Overlap Test', '11999999998', 'combo-completo',
    (select test_date from booking_test_state), '09:00', null
  )$$,
  'P0001',
  'Este horário acabou de ser reservado. Escolha outro horário.',
  'overlapping reservations are rejected by the database constraint'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.bookings'::regclass
      and conname = 'bookings_no_active_overlap'
      and contype = 'x'
  ),
  'overlap protection is a database exclusion constraint for concurrent inserts'
);

select lives_ok(
  $$update booking_test_state
    set combo_id = public.reserve_booking(
      'Combo Test', '11999999998', 'combo-completo', test_date, '09:30', null
    )$$,
  'a combo can start at the previous service end boundary'
);

select throws_ok(
  $$select public.reserve_booking(
    'Overlap Test', '11999999993', 'barba',
    (select test_date from booking_test_state), '10:00', null
  )$$,
  'P0001',
  'Este horário acabou de ser reservado. Escolha outro horário.',
  'a 60-minute combo blocks a service starting halfway through'
);

select lives_ok(
  $$update public.bookings b
    set status = 'cancelled'
    from booking_test_state s
    where b.id in (s.first_id, s.combo_id)$$,
  'cancellation releases active reservations'
);

select ok(
  exists (
    select 1 from booking_test_state s,
      public.get_available_booking_slots(s.test_date, 'cabelo') slots
    where slots.slot = '09:00'
  ),
  'a cancelled booking makes its slot available again'
);

select lives_ok(
  $$select public.reserve_booking(
    'Closing Boundary', '11999999997', 'cabelo',
    (select test_date from booking_test_state), '17:30', null
  )$$,
  'a 30-minute service may end exactly at closing'
);

select throws_ok(
  $$select public.reserve_booking(
    'Closing Test', '11999999996', 'combo-completo',
    (select test_date from booking_test_state), '17:30', null
  )$$,
  'P0001',
  'O horário escolhido está fora do expediente ou já passou',
  'a 60-minute service cannot extend past closing'
);

select throws_ok(
  $$select public.reserve_booking(
    'Opening Test', '11999999995', 'cabelo',
    (select test_date from booking_test_state), '08:30', null
  )$$,
  'P0001',
  'Escolha um horário válido dentro dos dias e do expediente configurados',
  'a reservation cannot start before opening'
);

select throws_ok(
  $$select public.reserve_booking(
    'Closing Test', '11999999994', 'cabelo',
    (select test_date from booking_test_state), '18:00', null
  )$$,
  'P0001',
  'Escolha um horário válido dentro dos dias e do expediente configurados',
  'a reservation cannot start at closing'
);

select throws_ok(
  $$select public.reserve_booking(
    'Weekend Test', '11999999992', 'cabelo',
    (select test_date + (6 - extract(isodow from test_date)::integer)
     from booking_test_state), '09:00', null
  )$$,
  'P0001',
  'Escolha um horário válido dentro dos dias e do expediente configurados',
  'a reservation cannot be made on Saturday'
);

select lives_ok(
  $$update public.site_settings
    set global_content = global_content || jsonb_build_object(
      'booking_opening_time', '10:00',
      'booking_closing_time', '17:00',
      'booking_working_days', '[1,2,3,4,5,6]'::jsonb
    )
    where id = 'global'$$,
  'the configured business hours can be updated'
);

select is(
  (select count(*)
   from booking_test_state s,
     public.get_booking_slots(s.test_date, 'cabelo') slots
   where slots.slot in ('10:00', '16:30')),
  2::bigint,
  'availability uses the configured opening and closing times'
);

select ok(
  exists (
    select 1
    from booking_test_state s,
      public.get_available_booking_slots(
        s.test_date + (6 - extract(isodow from s.test_date)::integer),
        'cabelo'
      )
    where slot = '10:00'
  ),
  'availability uses configured working days'
);

select ok(
  not exists (
    select 1
    from booking_test_state s,
      public.get_available_booking_slots(s.test_date, 'combo-completo')
    where slot = '16:30'
  ),
  'configured closing time still accounts for service duration'
);

select throws_ok(
  $$select public.reserve_booking(
    'Configured Opening Test', '11999999991', 'cabelo',
    (select test_date from booking_test_state), '09:30', null
  )$$,
  'P0001',
  'Escolha um horário válido dentro dos dias e do expediente configurados',
  'reservations cannot start before the configured opening time'
);

select throws_ok(
  $$select public.reserve_booking(
    'Configured Closing Test', '11999999990', 'cabelo',
    (select test_date from booking_test_state), '17:00', null
  )$$,
  'P0001',
  'Escolha um horário válido dentro dos dias e do expediente configurados',
  'reservations cannot start at the configured closing time'
);

select * from finish();
rollback;
