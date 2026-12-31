/**
 * What the Trips calendar says the ride and flight logs should hold.
 *
 * Every run plans the whole calendar from `TRIPS_FROM` on, not the week since
 * the last one, so a missed run, a late entry and a corrected event all come out
 * right without anything remembering what was done before. A row's id comes from
 * its event's, which is what lets a corrected event change its row rather than
 * add another.
 */

import { stableId } from '../rides/sql.ts';
import type { TripEvent } from './events.ts';
import { readFlight } from './flight.ts';
import type { FlightRefusal } from './flight.ts';
import { readTrains } from './train.ts';
import type { Network, TrainRefusal } from './train.ts';

/**
 * Everything before this was logged by hand. The `trips_writer` policies in
 * `supabase/migrations` hold the same date, so the job could not touch an older
 * row even if this changed.
 */
export const TRIPS_FROM = '2027-01-01';

/** No day has this many trains. It bounds the ids an event can own. */
const MOST_TRAINS = 20;

export interface RideRow {
  id: string;
  line_id: string;
  ridden_on: string;
  from_didok: string;
  to_didok: string;
  created_at: string;
}

export interface FlightRow {
  id: string;
  flown_on: string;
  origin: string;
  destination: string;
  airline: string;
  flight_number: string;
  duration_minutes: number;
  created_at: string;
}

export type Refusal =
  | TrainRefusal
  | FlightRefusal
  | 'has no date that can be read'
  | 'repeats; add each trip as its own event'
  | 'lists more than 20 trains';

export interface TripPlan {
  rides: RideRow[];
  flights: FlightRow[];
  /** One line per row, in the order travelled. */
  lines: string[];
  /** Ids these events owned under an earlier wording and no longer do. */
  retired: string[];
  /** Never the title: the job's log is public, like the repository. */
  refused: { date: string; reason: Refusal }[];
  upcoming: number;
}

export interface PlanContext {
  network: Network;
  knowsAirport: (code: string) => boolean;
  now: number;
}

const flightId = (uid: string) => stableId(`trips:${uid}:flight`);
const rideId = (uid: string, index: number) =>
  stableId(`trips:${uid}:${index}`);

function ownedBy(uid: string): string[] {
  return [
    flightId(uid),
    ...Array.from({ length: MOST_TRAINS }, (_, index) => rideId(uid, index)),
  ];
}

export function planTrips(
  events: TripEvent[],
  { network, knowsAirport, now }: PlanContext,
): TripPlan {
  const plan: TripPlan = {
    rides: [],
    flights: [],
    lines: [],
    retired: [],
    refused: [],
    upcoming: 0,
  };
  const seen = new Set<string>();
  const onDay = new Map<string, number>();
  const ordered = [...events].sort(
    (a, b) => (a.start?.at ?? 0) - (b.start?.at ?? 0),
  );

  // The pages order a day by `created_at`, since a date cannot tell its trips
  // apart, and one statement would give them all the same one.
  const stamp = (date: string) => {
    const index = onDay.get(date) ?? 0;

    onDay.set(date, index + 1);

    return new Date(Date.parse(date) + index * 1_000).toISOString();
  };

  for (const event of ordered) {
    const { uid, start, end } = event;
    const date = start?.date ?? 'undated';
    const refuse = (reason: Refusal) => plan.refused.push({ date, reason });

    if (start && date < TRIPS_FROM) continue;

    if (event.cancelled) {
      plan.retired.push(...ownedBy(uid));
      continue;
    }

    if (!start) {
      refuse('has no date that can be read');
      continue;
    }

    if ((end ?? start).at > now) {
      plan.upcoming += 1;
      plan.retired.push(...ownedBy(uid));
      continue;
    }

    if (event.recurs || uid === '' || seen.has(uid)) {
      refuse('repeats; add each trip as its own event');
      continue;
    }

    seen.add(uid);

    const flown = readFlight(event, knowsAirport);

    if (flown) {
      if (!flown.ok) {
        refuse(flown.reason);
        continue;
      }

      const { flight } = flown;

      plan.flights.push({
        id: flightId(uid),
        flown_on: date,
        origin: flight.origin,
        destination: flight.destination,
        airline: flight.airline,
        flight_number: flight.flightNumber,
        duration_minutes: flight.durationMinutes,
        created_at: stamp(date),
      });
      plan.lines.push(
        `${date} ${flight.airline}${flight.flightNumber} ${flight.origin} → ${flight.destination}, ${flight.durationMinutes} min`,
      );
      plan.retired.push(...ownedBy(uid).slice(1));
      continue;
    }

    const ridden = readTrains(event, network);

    if (!ridden.ok) {
      refuse(ridden.reason);
      continue;
    }

    if (ridden.legs.length > MOST_TRAINS) {
      refuse('lists more than 20 trains');
      continue;
    }

    ridden.legs.forEach((leg, index) => {
      plan.rides.push({
        id: rideId(uid, index),
        line_id: leg.lineId,
        ridden_on: date,
        from_didok: leg.fromDidok,
        to_didok: leg.toDidok,
        created_at: stamp(date),
      });
      plan.lines.push(`${date} ${leg.text}`);
    });
    plan.retired.push(
      flightId(uid),
      ...ownedBy(uid).slice(1 + ridden.legs.length),
    );
  }

  return plan;
}
