import type { Sql, TransactionSql } from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { stableId } from '../rides/sql.ts';
import { connectWriter, writeTrips } from './db.ts';
import type { FlightRow, RideRow, TripPlan } from './plan.ts';

/**
 * As the role the job uses, because half of what is tested is what that role may
 * not do. Opt-in and rolled back, like `reconcile/db.test.ts`.
 */
const DATABASE_URL = process.env.RAIL_TEST_DATABASE_URL;

class Rollback extends Error {}

const RIDE: RideRow = {
  id: '00000000-0000-5000-8000-000000000001',
  line_id: 'fernverkehr:IR70',
  ridden_on: '2027-01-12',
  from_didok: '8505000',
  to_didok: '8502204',
  created_at: '2027-01-12T00:00:00.000Z',
};
const FLIGHT: FlightRow = {
  id: '00000000-0000-5000-8000-000000000002',
  flown_on: '2027-01-15',
  origin: 'ZRH',
  destination: 'LHR',
  airline: 'LX',
  flight_number: '326',
  duration_minutes: 110,
  created_at: '2027-01-15T00:00:00.000Z',
};

const plan = (fields: Partial<TripPlan>): TripPlan => ({
  rides: [],
  flights: [],
  lines: [],
  retired: [],
  refused: [],
  upcoming: 0,
  ...fields,
});

describe.skipIf(DATABASE_URL === undefined)('the Trips job in Postgres', () => {
  let sql: Sql;

  beforeAll(() => {
    sql = connectWriter(DATABASE_URL ?? '');
  });

  afterAll(async () => {
    await sql.end();
  });

  async function asWriter(
    run: (tx: TransactionSql) => Promise<void>,
  ): Promise<void> {
    const attempt = sql.begin(async tx => {
      await tx`grant trips_writer to current_user`;
      await tx`set local role trips_writer`;
      await run(tx);
      throw new Rollback();
    });

    await expect(attempt).rejects.toBeInstanceOf(Rollback);
  }

  it('writes once, and nothing when the calendar has not changed', async () => {
    await asWriter(async tx => {
      const trips = plan({ rides: [RIDE], flights: [FLIGHT] });

      expect(await writeTrips(tx, trips)).toEqual({
        rides: 1,
        flights: 1,
        removed: 0,
      });
      expect(await writeTrips(tx, trips)).toEqual({
        rides: 0,
        flights: 0,
        removed: 0,
      });
    });
  });

  it('changes the row of a corrected event and removes a retired one', async () => {
    await asWriter(async tx => {
      await writeTrips(tx, plan({ rides: [RIDE], flights: [FLIGHT] }));

      expect(
        await writeTrips(
          tx,
          plan({
            rides: [{ ...RIDE, to_didok: '8503000' }],
            retired: [FLIGHT.id],
          }),
        ),
      ).toEqual({ rides: 1, flights: 0, removed: 1 });

      const rows = await tx`
        select to_didok from public.rail_rides where id = ${RIDE.id}
      `;

      expect([...rows]).toEqual([{ to_didok: '8503000' }]);
    });
  });

  it('retires more rows than a statement can have parameters', async () => {
    await asWriter(async tx => {
      await writeTrips(tx, plan({ rides: [RIDE], flights: [FLIGHT] }));

      const unused = Array.from({ length: 65_536 }, (_, index) =>
        stableId(`unused:${index}`),
      );

      expect(
        await writeTrips(
          tx,
          plan({ retired: [...unused, RIDE.id, FLIGHT.id] }),
        ),
      ).toEqual({ rides: 0, flights: 0, removed: 2 });
    });
  });

  it('keeps an aircraft filled in by hand', async () => {
    await asWriter(async tx => {
      await writeTrips(tx, plan({ flights: [FLIGHT] }));
      await tx`update public.flights set aircraft = 'A321neo' where id = ${FLIGHT.id}`;
      await writeTrips(
        tx,
        plan({ flights: [{ ...FLIGHT, duration_minutes: 115 }] }),
      );

      const rows = await tx`
        select aircraft, duration_minutes from public.flights where id = ${FLIGHT.id}
      `;

      expect([...rows]).toEqual([
        { aircraft: 'A321neo', duration_minutes: 115 },
      ]);
    });
  });

  it('cannot see, change or add a row from before 2027', async () => {
    await asWriter(async tx => {
      const [{ count }] = await tx`
        select count(*)::int from public.rail_rides where ridden_on < '2027-01-01'
      `;
      const removed = await tx`
        delete from public.rail_rides where ridden_on < '2027-01-01'
      `;

      expect(count).toBe(0);
      expect(removed.count).toBe(0);
      await expect(
        tx.savepoint(inner =>
          writeTrips(
            inner,
            plan({ rides: [{ ...RIDE, ridden_on: '2026-12-31' }] }),
          ),
        ),
      ).rejects.toThrow('row-level security');
    });
  });

  it('cannot read or write any other table', async () => {
    await asWriter(async tx => {
      await expect(
        tx.savepoint(inner => inner`select * from public.rail_lines`),
      ).rejects.toThrow('permission denied');
    });
  });
});
