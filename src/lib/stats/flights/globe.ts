import type { GeoPoint } from '@/lib/stats/flights/geo';
import { airportVisits, rankRoutes } from '@/lib/stats/flights/stats';
import type { Airport, FlightLeg } from '@/lib/stats/flights/types';

/**
 * What the flight globe draws, and nothing else.
 *
 * `FlightGlobe` is a client component, so React serializes its props into the
 * page's RSC payload. Handing it `FlightLeg[]` would ship every flight's date,
 * number and row id to the browser; none of them is drawn. These shapes are
 * derived on the server instead, and each field is picked rather than spread,
 * so a field added to `Airport` or `Flight` later does not cross the boundary
 * by accident.
 */

export interface GlobeEndpoint extends GeoPoint {
  iata: string;
  city: string;
}

export interface GlobeRoute {
  key: string;
  from: GlobeEndpoint;
  to: GlobeEndpoint;
  flights: number;
  distanceKm: number;
}

export interface GlobeAirport extends GlobeEndpoint {
  visits: number;
}

const endpoint = ({ iata, city, lat, lon }: Airport): GlobeEndpoint => ({
  iata,
  city,
  lat,
  lon,
});

/** Routes ranked as `rankRoutes` ranks them, airports as `airportVisits`. */
export function globeData(legs: FlightLeg[]): {
  routes: GlobeRoute[];
  airports: GlobeAirport[];
} {
  return {
    routes: rankRoutes(legs).map(({ key, a, b, flights, distanceKm }) => ({
      key,
      from: endpoint(a),
      to: endpoint(b),
      flights,
      distanceKm,
    })),
    airports: airportVisits(legs).map(({ airport, visits }) => ({
      ...endpoint(airport),
      visits,
    })),
  };
}
