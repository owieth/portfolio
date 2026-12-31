/**
 * The ids of rides, and of the rows the Trips job writes.
 *
 * Every row carries an id derived from its own contents, so an insert can end
 * `on conflict (id) do nothing` and a seed is safe to run twice. Without it a
 * second `db push --include-seed` would double the ride log, which for a table
 * whose whole purpose is counting would be the worst kind of quiet wrong.
 */

import { createHash } from 'node:crypto';

/** A row of `public.rail_rides`, less the id and the timestamp it defaults. */
export interface Ride {
  lineId: string;
  riddenOn: string;
  fromDidok: string;
  toDidok: string;
}

/**
 * A v5-style UUID over a row's own identity. Not a real namespaced UUID — the
 * namespace is a prefix of the string rather than a registered one — but it is
 * stable, collision-resistant enough for a few thousand rows, and reproducible.
 */
export function stableId(identity: string): string {
  const digest = createHash('sha1').update(identity).digest('hex');
  const variant = ((parseInt(digest.slice(16, 18), 16) & 0x3f) | 0x80).toString(
    16,
  );

  return [
    digest.slice(0, 8),
    digest.slice(8, 12),
    `5${digest.slice(13, 16)}`,
    `${variant}${digest.slice(18, 20)}`,
    digest.slice(20, 32),
  ].join('-');
}

export function rideId(ride: Ride): string {
  return stableId(
    `rail_rides:${ride.lineId}:${ride.riddenOn}:${ride.fromDidok}:${ride.toDidok}`,
  );
}
