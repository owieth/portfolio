/** `--apply`, declared by the reconcile, and the job's two secrets. */

import type { FlagValue } from '../fetch/options.ts';

export interface TripsOptions {
  calendarUrl: string;
  /** Null for a dry run, which reads the calendar and never a database. */
  databaseUrl: string | null;
}

export type ParsedTripsOptions =
  { ok: true; value: TripsOptions } | { ok: false; error: string };

export function parseTripsOptions(
  values: Record<string, FlagValue>,
  env: Record<string, string | undefined> = process.env,
): ParsedTripsOptions {
  if (values.apply !== undefined && values.apply !== true) {
    return { ok: false, error: '--apply takes no value' };
  }

  // Calendar.app hands out `webcal://`, which is `https://` under another name.
  const calendarUrl = (env.TRIPS_CALENDAR_URL ?? '')
    .trim()
    .replace(/^webcal:/, 'https:');

  // Neither message repeats the value: the link is the only thing between the
  // calendar and anyone who reads the log.
  if (!URL.canParse(calendarUrl) || !calendarUrl.startsWith('https://')) {
    return {
      ok: false,
      error:
        'TRIPS_CALENDAR_URL is not set to the webcal:// or https:// link of the Trips calendar',
    };
  }

  if (values.apply !== true) {
    return { ok: true, value: { calendarUrl, databaseUrl: null } };
  }

  const databaseUrl = (env.TRIPS_DATABASE_URL ?? '').trim();

  if (!/^postgres(ql)?:\/\//.test(databaseUrl) || !URL.canParse(databaseUrl)) {
    return {
      ok: false,
      error:
        "TRIPS_DATABASE_URL is not set to the trips_writer role's postgresql:// connection string",
    };
  }

  return { ok: true, value: { calendarUrl, databaseUrl } };
}
