/**
 * `pnpm trips:data`: log the rides and flights in the Trips calendar.
 *
 * Trips is an iCloud calendar of its own, shared by its link, so the job reads
 * trips and never the rest of the calendar. It is a dry run unless `--apply` is
 * given. The `Trips` workflow runs it every week.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { AIRPORTS } from '../../src/lib/stats/flights/airports.ts';
import { parseCsv } from './diff/csv.ts';
import { LINE_STOPS_CSV, LINES_CSV } from './emit.ts';
import { RAIL_DIR } from './paths.ts';
import { connectWriter, writeTrips } from './trips/db.ts';
import { readTrips } from './trips/events.ts';
import type { TripsOptions } from './trips/options.ts';
import { planTrips } from './trips/plan.ts';
import type { TripPlan } from './trips/plan.ts';
import { networkOf } from './trips/train.ts';

type Log = (message: string) => void;

const TIMEOUT_MS = 30_000;

/** Failures say what happened and never where, for the reason `options.ts` gives. */
async function fetchCalendar(url: string, get: typeof fetch): Promise<string> {
  let response: Response;

  try {
    response = await get(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new Error('the Trips calendar could not be reached');
  }

  if (!response.ok) {
    throw new Error(`the Trips calendar answered ${response.status}`);
  }

  const text = await response.text();

  if (!text.includes('BEGIN:VCALENDAR')) {
    throw new Error('the Trips calendar link did not answer with a calendar');
  }

  return text;
}

async function csv(file: string) {
  return parseCsv(await readFile(join(RAIL_DIR, file), 'utf8'));
}

export async function logTrips(
  { calendarUrl, databaseUrl }: TripsOptions,
  log: Log,
  { get = fetch, now = Date.now() } = {},
): Promise<TripPlan> {
  const [text, lines, stops] = await Promise.all([
    fetchCalendar(calendarUrl, get),
    csv(LINES_CSV),
    csv(LINE_STOPS_CSV),
  ]);
  const plan = planTrips(readTrips(text), {
    network: networkOf(lines, stops),
    knowsAirport: code => Object.hasOwn(AIRPORTS, code),
    now,
  });

  plan.lines.forEach(line => log(line));
  log(
    `${plan.rides.length} rides and ${plan.flights.length} flights in the calendar, ${plan.upcoming} events still to come`,
  );

  if (databaseUrl === null) {
    log('dry run, nothing written; pass --apply to write');
  } else {
    const sql = connectWriter(databaseUrl);

    try {
      const written = await sql.begin(tx => writeTrips(tx, plan));

      log(
        `wrote ${written.rides} new or changed rides and ${written.flights} flights, removed ${written.removed}`,
      );
    } finally {
      await sql.end();
    }
  }

  for (const { date, reason } of plan.refused) {
    log(`skipped: the event on ${date} ${reason}`);
  }

  return plan;
}
