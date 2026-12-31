-- Out to Krakow and back. The outbound was flown by Helvetic for SWISS, which
-- is why it is an Embraer: the airline is the one on the ticket. Block times
-- are the published December 2026 schedule.

insert into public.flights
  (flown_on, origin, destination, airline, flight_number, aircraft, duration_minutes)
values
  ('2026-12-27', 'ZRH', 'KRK', 'LX', '1370', 'E195-E2', 105),
  ('2026-12-30', 'KRK', 'ZRH', 'LX', '1371', 'A220-300', 105);
