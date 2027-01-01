/** The plan, written in one transaction as the `trips_writer` role. */

import postgres from 'postgres';
import type { Sql, TransactionSql } from 'postgres';

import type { TripPlan } from './plan.ts';

export interface Written {
  /** New or changed. A row the calendar still agrees with is not touched. */
  rides: number;
  flights: number;
  removed: number;
}

export function connectWriter(url: string): Sql {
  const local = ['127.0.0.1', 'localhost'].includes(new URL(url).hostname);

  return postgres(url, {
    max: 1,
    prepare: false,
    ssl: local ? false : 'require',
    onnotice: () => {},
  });
}

export async function writeTrips(
  tx: TransactionSql,
  { rides, flights, retired }: TripPlan,
): Promise<Written> {
  const written: Written = { rides: 0, flights: 0, removed: 0 };

  if (retired.length > 0) {
    const gone = [
      await tx`delete from public.rail_rides where id = any(${retired}::uuid[])`,
      await tx`delete from public.flights where id = any(${retired}::uuid[])`,
    ];

    written.removed = gone[0].count + gone[1].count;
  }

  if (rides.length > 0) {
    const { count } = await tx`
      insert into public.rail_rides as held ${tx(rides)}
      on conflict (id) do update set
        line_id = excluded.line_id,
        ridden_on = excluded.ridden_on,
        from_didok = excluded.from_didok,
        to_didok = excluded.to_didok,
        created_at = excluded.created_at
      where (held.line_id, held.ridden_on, held.from_didok, held.to_didok, held.created_at)
        is distinct from
        (excluded.line_id, excluded.ridden_on, excluded.from_didok, excluded.to_didok, excluded.created_at)
    `;

    written.rides = count;
  }

  if (flights.length > 0) {
    // `aircraft` is left alone: the calendar does not know it, and it can be
    // filled in by hand in Studio without the next run undoing that.
    const { count } = await tx`
      insert into public.flights as held ${tx(flights)}
      on conflict (id) do update set
        flown_on = excluded.flown_on,
        origin = excluded.origin,
        destination = excluded.destination,
        airline = excluded.airline,
        flight_number = excluded.flight_number,
        duration_minutes = excluded.duration_minutes,
        created_at = excluded.created_at
      where (held.flown_on, held.origin, held.destination, held.airline, held.flight_number, held.duration_minutes, held.created_at)
        is distinct from
        (excluded.flown_on, excluded.origin, excluded.destination, excluded.airline, excluded.flight_number, excluded.duration_minutes, excluded.created_at)
    `;

    written.flights = count;
  }

  return written;
}
