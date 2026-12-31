/**
 * Calendar times as instants.
 *
 * A flight's block time is the one number here that needs a real clock: it
 * leaves in one time zone and lands in another, so subtracting the wall times
 * is an hour out on every flight to London.
 */

/** Where a time without a zone of its own, an all-day event, is read. */
export const HOME_ZONE = 'Europe/Zurich';

const STAMP = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/;

export interface Moment {
  /** `YYYY-MM-DD` on the clock of the place the event is in. */
  date: string;
  /** Milliseconds since the epoch. */
  at: number;
  allDay: boolean;
}

/** What `zone`'s clock is ahead of UTC at `at`, in milliseconds. */
function offsetAt(at: number, zone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(at)
      .map(({ type, value }) => [type, Number(value)]),
  );

  return (
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ) - at
  );
}

function zonedInstant(wall: number, zone: string): number {
  // The offset depends on the instant and the instant on the offset. The second
  // pass settles a wall time within hours of a clock change.
  const guess = wall - offsetAt(wall, zone);

  return wall - offsetAt(guess, zone);
}

function dateIn(at: number, zone: string): string {
  return new Date(at + offsetAt(at, zone)).toISOString().slice(0, 10);
}

/** Null for a value that is not an iCalendar time, or a zone Node cannot name. */
export function parseMoment(value: string, params: string): Moment | null {
  const match = STAMP.exec(value.trim());

  if (!match) return null;

  const [, year, month, day, hour, minute, second, utc] = match;
  const allDay = hour === undefined;
  const wall = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour ?? 0),
    Number(minute ?? 0),
    Number(second ?? 0),
  );

  if (utc) return { date: dateIn(wall, HOME_ZONE), at: wall, allDay };

  const zone = /;TZID="?([^";]+)"?/.exec(params)?.[1] ?? HOME_ZONE;

  try {
    return {
      date: `${year}-${month}-${day}`,
      at: zonedInstant(wall, zone),
      allDay,
    };
  } catch {
    return null;
  }
}
