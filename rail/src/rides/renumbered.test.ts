import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { parseCsv } from '../diff/csv.ts';
import { RAIL_DIR } from '../paths.ts';
import { RENUMBERED, currentLine } from './renumbered.ts';
import { rideId } from './sql.ts';

const read = (path: string) => readFileSync(path, 'utf8');
const LINE_IDS = new Set(
  parseCsv(read(join(RAIL_DIR, 'lines.csv'))).map(({ id }) => id),
);

const seeded = (file: string) =>
  [
    ...read(
      fileURLToPath(
        new URL(`../../../supabase/seeds/${file}`, import.meta.url),
      ),
    ).matchAll(/^ {2}\('([^']+)', '([^']+)', '([^']+)', '(\d+)', '(\d+)'\)/gm),
  ].map(([, id, lineId, riddenOn, fromDidok, toDidok]) => ({
    id,
    ride: { lineId, riddenOn, fromDidok, toDidok },
  }));

describe('RENUMBERED', () => {
  it('ends every chain at a line in the catalog', () => {
    const gone = Object.keys(RENUMBERED).filter(
      lineId => !LINE_IDS.has(currentLine(lineId)),
    );

    expect(gone).toEqual([]);
  });
});

describe.each(['rail_rides.sql', 'rail_rides_logged.sql'])('%s', file => {
  const rides = seeded(file);

  it('has every ride on a line in the catalog', () => {
    expect(rides.length).toBeGreaterThan(500);
    expect(rides.filter(({ ride }) => !LINE_IDS.has(ride.lineId))).toEqual([]);
  });

  it('gives every ride the id of the line it was logged on', () => {
    const wrong = rides.filter(({ id, ride }) => {
      const loggedOn = [
        ride.lineId,
        ...Object.keys(RENUMBERED).filter(
          lineId => currentLine(lineId) === ride.lineId,
        ),
      ];

      return !loggedOn.some(lineId => rideId({ ...ride, lineId }) === id);
    });

    expect(wrong).toEqual([]);
  });
});
