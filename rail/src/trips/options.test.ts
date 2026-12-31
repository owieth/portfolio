import { describe, expect, it } from 'vitest';

import { parseTripsOptions } from './options.ts';

const CALENDAR = 'webcal://p01-caldav.example.com/published/2/secret';
const DATABASE = 'postgresql://trips_writer:pw@localhost:5432/postgres';

describe('parseTripsOptions', () => {
  it('reads a webcal link as https and needs no database for a dry run', () => {
    expect(parseTripsOptions({}, { TRIPS_CALENDAR_URL: CALENDAR })).toEqual({
      ok: true,
      value: {
        calendarUrl: 'https://p01-caldav.example.com/published/2/secret',
        databaseUrl: null,
      },
    });
  });

  it('needs the database to apply', () => {
    const env = { TRIPS_CALENDAR_URL: CALENDAR };

    expect(parseTripsOptions({ apply: true }, env).ok).toBe(false);
    expect(
      parseTripsOptions(
        { apply: true },
        { ...env, TRIPS_DATABASE_URL: DATABASE },
      ),
    ).toMatchObject({ ok: true, value: { databaseUrl: DATABASE } });
  });

  it('does not repeat a link it refuses', () => {
    const result = parseTripsOptions(
      {},
      { TRIPS_CALENDAR_URL: 'http://secret' },
    );

    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain('secret');
  });
});
