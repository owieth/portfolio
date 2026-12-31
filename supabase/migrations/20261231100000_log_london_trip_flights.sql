-- Out to London and back, both on SWISS from the same two airports. Block times
-- are the published December 2026 schedule.

insert into public.flights
  (flown_on, origin, destination, airline, flight_number, aircraft, duration_minutes)
values
  ('2026-12-17', 'ZRH', 'LHR', 'LX', '326', 'A321neo', 110),
  ('2026-12-22', 'LHR', 'ZRH', 'LX', '325', 'A320neo', 110);
