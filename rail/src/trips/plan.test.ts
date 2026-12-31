import { describe, expect, it } from 'vitest';

import type { TripEvent } from './events.ts';
import { planTrips } from './plan.ts';
import { parseMoment } from './time.ts';
import { networkOf } from './train.ts';

const line = (id: string, name: string) => ({
  id,
  display_name: name,
  category: 'IR',
  trips_per_week: '100',
});
const stop = (id: string, name: string, didok: string) => ({
  line_id: id,
  stop_name: name,
  didok,
});
const NETWORK = networkOf(
  [line('ir70', 'IR70')],
  [
    stop('ir70', 'Luzern', '8505000'),
    stop('ir70', 'Zug', '8502204'),
    stop('ir70', 'Zürich HB', '8503000'),
  ],
);

function event(fields: Partial<TripEvent> & { day?: string }): TripEvent {
  const { day = '20270112', ...rest } = fields;
  const zone = ';TZID=Europe/Zurich';

  return {
    uid: 'one',
    title: 'IR70 Luzern – Zug',
    notes: '',
    start: parseMoment(`${day}T080000`, zone),
    end: parseMoment(`${day}T083000`, zone),
    cancelled: false,
    recurs: false,
    ...rest,
  };
}

const plan = (...events: TripEvent[]) =>
  planTrips(events, {
    network: NETWORK,
    knowsAirport: () => true,
    now: Date.parse('2027-02-01T00:00:00Z'),
  });

describe('planTrips', () => {
  it('turns an event into its ride', () => {
    expect(plan(event({})).rides).toEqual([
      expect.objectContaining({
        line_id: 'ir70',
        ridden_on: '2027-01-12',
        from_didok: '8505000',
        to_didok: '8502204',
      }),
    ]);
  });

  it('ignores everything before 2027', () => {
    expect(plan(event({ day: '20261231' }))).toMatchObject({
      rides: [],
      refused: [],
    });
  });

  it('waits for a trip that has not ended', () => {
    expect(plan(event({ day: '20270301' }))).toMatchObject({
      rides: [],
      refused: [],
      upcoming: 1,
    });
  });

  it('keeps the id of an event whose wording changed', () => {
    const [before] = plan(event({})).rides;
    const [after] = plan(event({ title: 'IR70 Luzern – Zürich HB' })).rides;

    expect(after.id).toBe(before.id);
    expect(after.to_didok).toBe('8503000');
  });

  it('retires the return ride once an event is one way', () => {
    const both = plan(event({ title: 'IR70 Luzern ↔ Zug' }));
    const single = plan(event({}));

    expect(single.retired).toContain(both.rides[1].id);
    expect(single.retired).not.toContain(single.rides[0].id);
  });

  it('retires the rides of a cancelled event and of one moved to later', () => {
    const [{ id }] = plan(event({})).rides;

    expect(plan(event({ cancelled: true })).retired).toContain(id);
    expect(plan(event({ day: '20270301' })).retired).toContain(id);
  });

  it('leaves the rides of an event it cannot read as they are', () => {
    const { retired, refused } = plan(event({ title: 'IR99 Luzern – Zug' }));

    expect(retired).toEqual([]);
    expect(refused).toHaveLength(1);
  });

  it('orders a day by when its trips left', () => {
    const later = event({
      uid: 'two',
      title: 'IR70 Zug – Luzern',
      start: parseMoment('20270112T180000', ';TZID=Europe/Zurich'),
      end: parseMoment('20270112T183000', ';TZID=Europe/Zurich'),
    });

    expect(plan(later, event({})).rides.map(ride => ride.created_at)).toEqual([
      '2027-01-12T00:00:00.000Z',
      '2027-01-12T00:00:01.000Z',
    ]);
  });

  it('never repeats a title in what it reports', () => {
    const { refused } = plan(
      event({ title: 'Doctor' }),
      event({ uid: '', recurs: true }),
    );

    expect(refused).toHaveLength(2);
    expect(JSON.stringify(refused)).not.toContain('Doctor');
  });
});
