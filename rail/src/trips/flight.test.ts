import { describe, expect, it } from 'vitest';

import { readFlight } from './flight.ts';
import { parseMoment } from './time.ts';

const event = (title: string, end = '20270115T175000') => ({
  title,
  start: parseMoment('20270115T170000', ';TZID=Europe/Zurich'),
  end: parseMoment(end, ';TZID=Europe/London'),
});
const knows = (code: string) => ['ZRH', 'LHR'].includes(code);

describe('readFlight', () => {
  it.each(['LX326 ZRH – LHR', 'LX 326 ZRH-LHR', 'LX326: ZRH → LHR'])(
    'reads %s, with the time across the zones',
    title => {
      expect(readFlight(event(title), knows)).toEqual({
        ok: true,
        flight: {
          airline: 'LX',
          flightNumber: '326',
          origin: 'ZRH',
          destination: 'LHR',
          durationMinutes: 110,
        },
      });
    },
  );

  it('leaves a train alone', () => {
    expect(readFlight(event('IR75 Luzern – Zürich HB'), knows)).toBeNull();
  });

  it('refuses a flight without times', () => {
    expect(
      readFlight({ ...event('LX326 ZRH – LHR'), end: null }, knows),
    ).toMatchObject({ ok: false });
  });

  it('refuses a flight that lands before it leaves', () => {
    expect(
      readFlight(event('LX326 ZRH – LHR', '20270115T150000'), knows),
    ).toMatchObject({ ok: false });
  });

  it('refuses an airport the site cannot place', () => {
    expect(readFlight(event('LX1326 ZRH – SVO'), knows)).toEqual({
      ok: false,
      reason: 'names an airport the site does not know yet',
    });
  });
});
