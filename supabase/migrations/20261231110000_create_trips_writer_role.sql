-- The account the weekly Trips job writes with. The job runs on GitHub, and the
-- project's own database password does not belong there: this role can reach two
-- tables, and in them only rows from 2027 on, which is where the job starts and
-- the hand-written log ends.
--
-- It cannot log in until it is given a password, by hand and never in git:
--
--   alter role trips_writer with login password '…';

do $$
begin
  if not exists (select from pg_roles where rolname = 'trips_writer') then
    create role trips_writer nologin noinherit;
  end if;
end
$$;

grant usage on schema public to trips_writer;
grant select, insert, update, delete on public.rail_rides to trips_writer;
grant select, insert, update, delete on public.flights to trips_writer;

create policy "The Trips job writes rides from 2027 on"
  on public.rail_rides for all
  to trips_writer
  using (ridden_on >= date '2027-01-01')
  with check (ridden_on >= date '2027-01-01');

create policy "The Trips job writes flights from 2027 on"
  on public.flights for all
  to trips_writer
  using (flown_on >= date '2027-01-01')
  with check (flown_on >= date '2027-01-01');
