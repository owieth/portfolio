import { describe, expect, it } from 'vitest';

import { logTrips } from './trips.ts';

const URL = 'https://calendar.example.com/secret-token';
const NOW = Date.parse('2027-02-01T00:00:00Z');

const event = (uid: string, title: string) =>
  [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SUMMARY:${title}`,
    'DTSTART;TZID=Europe/Zurich:20270115T080000',
    'DTEND;TZID=Europe/Zurich:20270115T094500',
    'END:VEVENT',
  ].join('\r\n');

const answering =
  (body: string, status = 200): typeof fetch =>
  async () =>
    new Response(body, { status });

const run = async (get: typeof fetch) => {
  const log: string[] = [];
  const plan = await logTrips(
    { calendarUrl: URL, databaseUrl: null },
    message => log.push(message),
    { get, now: NOW },
  );

  return { plan, log: log.join('\n') };
};

describe('logTrips', () => {
  it('plans rides and flights and keeps an unreadable title out of the log', async () => {
    const { plan, log } = await run(
      answering(
        [
          'BEGIN:VCALENDAR',
          event('a', 'IR75 Luzern – Zürich HB'),
          event('b', 'LX326 ZRH – LHR'),
          event('c', 'Doctor'),
          'END:VCALENDAR',
        ].join('\r\n'),
      ),
    );

    expect(plan.rides).toHaveLength(1);
    expect(plan.flights).toHaveLength(1);
    expect(log).toContain('IR75 Luzern → Zürich HB');
    expect(log).toContain('skipped: the event on 2027-01-15');
    expect(log).not.toContain('Doctor');
  });

  it.each<[string, typeof fetch]>([
    ['refuses', answering('', 404)],
    ['answers with a page', answering('<html>')],
    [
      'cannot be reached',
      async url => {
        throw new Error(`failed on ${String(url)}`);
      },
    ],
  ])('fails without naming the link when the calendar %s', async (_, get) => {
    const failure = await run(get).catch((error: Error) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(String((failure as Error).stack)).not.toContain('secret-token');
  });
});
