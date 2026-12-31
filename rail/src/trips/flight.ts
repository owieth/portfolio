/** `LX326 ZRH – LHR`, with the event's times as the scheduled block time. */

import type { TripEvent } from './events.ts';

export interface FlightTrip {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  durationMinutes: number;
}

export type FlightRefusal =
  | 'is a flight without a departure and an arrival time'
  | 'is a flight whose times are not a flight apart'
  | 'names an airport the site does not know yet';

export type FlightResult =
  { ok: true; flight: FlightTrip } | { ok: false; reason: FlightRefusal };

const FLIGHT =
  /^([A-Z][A-Z0-9]|\d[A-Z])\s?(\d{1,4}):?\s+([A-Z]{3})\s*(?:→|->|–|—|-|to)\s*([A-Z]{3})$/;

const MINUTE = 60_000;
/** The longest scheduled flight there is takes about 19 hours. */
const LONGEST = 20 * 60;

/** Null for an event that is not a flight. */
export function readFlight(
  { title, start, end }: Pick<TripEvent, 'title' | 'start' | 'end'>,
  knowsAirport: (code: string) => boolean,
): FlightResult | null {
  const match = FLIGHT.exec(title);

  if (!match) return null;

  const [, airline, flightNumber, origin, destination] = match;

  if (!start || !end || start.allDay || end.allDay) {
    return {
      ok: false,
      reason: 'is a flight without a departure and an arrival time',
    };
  }

  const durationMinutes = Math.round((end.at - start.at) / MINUTE);

  if (
    durationMinutes <= 0 ||
    durationMinutes > LONGEST ||
    origin === destination
  ) {
    return {
      ok: false,
      reason: 'is a flight whose times are not a flight apart',
    };
  }

  // The site drops a flight it cannot place, so it waits here, visibly, until
  // the airport is added. The next run then picks it up.
  if (!knowsAirport(origin) || !knowsAirport(destination)) {
    return {
      ok: false,
      reason: 'names an airport the site does not know yet',
    };
  }

  return {
    ok: true,
    flight: { airline, flightNumber, origin, destination, durationMinutes },
  };
}
