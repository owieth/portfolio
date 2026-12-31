import { describe, expect, it } from 'vitest';

import { readTrips } from './events.ts';

const feed = (...lines: string[]) =>
  [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    ...lines,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

describe('readTrips', () => {
  it('reads the title, the notes and both times', () => {
    const [event] = readTrips(
      feed(
        'UID:one',
        'SUMMARY:Biel',
        'DESCRIPTION:IR75 Luzern – Zürich HB\\nIC5 Zürich HB – Biel',
        'DTSTART;TZID=Europe/Zurich:20270115T080000',
        'DTEND;TZID=Europe/Zurich:20270115T103000',
      ),
    );

    expect(event).toMatchObject({
      uid: 'one',
      title: 'Biel',
      notes: 'IR75 Luzern – Zürich HB\nIC5 Zürich HB – Biel',
      cancelled: false,
      recurs: false,
    });
    expect(event.start?.date).toBe('2027-01-15');
    expect(event.end!.at - event.start!.at).toBe(150 * 60_000);
  });

  it("does not take an alarm's text for the notes", () => {
    const [event] = readTrips(
      feed(
        'UID:one',
        'DTSTART:20270115T080000Z',
        'BEGIN:VALARM',
        'DESCRIPTION:Reminder',
        'END:VALARM',
      ),
    );

    expect(event.notes).toBe('');
  });

  it('flags a cancelled event and a repeating one', () => {
    expect(readTrips(feed('STATUS:CANCELLED'))[0].cancelled).toBe(true);
    expect(readTrips(feed('RRULE:FREQ=WEEKLY'))[0].recurs).toBe(true);
  });
});
