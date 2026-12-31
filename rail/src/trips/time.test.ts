import { describe, expect, it } from 'vitest';

import { parseMoment } from './time.ts';

const iso = (value: string, params = '') => {
  const moment = parseMoment(value, params);

  return moment && new Date(moment.at).toISOString();
};

describe('parseMoment', () => {
  it('reads a wall time in its own zone', () => {
    expect(iso('20270115T100000', ';TZID=Europe/Zurich')).toBe(
      '2027-01-15T09:00:00.000Z',
    );
    expect(iso('20270115T100000', ';TZID=Europe/London')).toBe(
      '2027-01-15T10:00:00.000Z',
    );
  });

  it('follows the clock change', () => {
    expect(iso('20270328T013000', ';TZID=Europe/Zurich')).toBe(
      '2027-03-28T00:30:00.000Z',
    );
    expect(iso('20270328T033000', ';TZID=Europe/Zurich')).toBe(
      '2027-03-28T01:30:00.000Z',
    );
  });

  it('dates a UTC time on the clock at home', () => {
    expect(parseMoment('20270114T233000Z', '')?.date).toBe('2027-01-15');
  });

  it('starts an all-day event at midnight at home', () => {
    expect(parseMoment('20270115', ';VALUE=DATE')).toEqual({
      date: '2027-01-15',
      at: Date.parse('2027-01-14T23:00:00Z'),
      allDay: true,
    });
  });

  it('answers null for a time or a zone it cannot read', () => {
    expect(parseMoment('tomorrow', '')).toBeNull();
    expect(parseMoment('20270115T100000', ';TZID=Mars/Olympus')).toBeNull();
  });
});
