/**
 * The events of the Trips calendar, as the plan reads them.
 *
 * Separate from `parseIcs`, which is narrow on purpose: it reads an export of
 * the whole personal calendar and never touches a description. This feed holds
 * trips and nothing else, so the notes are read too, because that is where a
 * day with several trains lists them.
 */

import { eventBlocks, property, unescape } from '../rides/ics.ts';
import { parseMoment } from './time.ts';
import type { Moment } from './time.ts';

export interface TripEvent {
  /** Stable across edits, which is what makes an edited event the same row. */
  uid: string;
  title: string;
  notes: string;
  start: Moment | null;
  end: Moment | null;
  cancelled: boolean;
  /** One `VEVENT` that stands for more than one day. */
  recurs: boolean;
}

/** An alarm nests in its event and has a `DESCRIPTION` of its own. */
function withoutAlarms(event: string): string {
  return event.replaceAll(/BEGIN:VALARM[\s\S]*?END:VALARM/g, '');
}

function moment(event: string, name: string): Moment | null {
  const found = property(event, name);

  return found ? parseMoment(found.value, found.params) : null;
}

export function readTrips(text: string): TripEvent[] {
  return eventBlocks(text)
    .map(withoutAlarms)
    .map(event => {
      const read = (name: string) =>
        unescape(property(event, name)?.value ?? '').trim();

      return {
        uid: read('UID'),
        title: read('SUMMARY'),
        notes: read('DESCRIPTION'),
        start: moment(event, 'DTSTART'),
        end: moment(event, 'DTEND'),
        cancelled: read('STATUS') === 'CANCELLED',
        recurs:
          property(event, 'RRULE') !== undefined ||
          property(event, 'RECURRENCE-ID') !== undefined,
      };
    });
}
