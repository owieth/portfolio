import { describe, expect, it } from 'vitest';

import { globeData } from '@/lib/stats/flights/globe';
import { SEED } from '@/lib/stats/flights/seed.fixture';
import { airportVisits, rankRoutes, toLegs } from '@/lib/stats/flights/stats';

const SEED_LEGS = toLegs([...SEED]);

describe('globeData', () => {
  const { routes, airports } = globeData(SEED_LEGS);

  it('keeps the ranking of rankRoutes and airportVisits', () => {
    expect(routes.map(route => route.key)).toEqual(
      rankRoutes(SEED_LEGS).map(route => route.key),
    );
    expect(airports.map(airport => airport.iata)).toEqual(
      airportVisits(SEED_LEGS).map(visit => visit.airport.iata),
    );
  });

  it('shapes a route with its endpoints in key order', () => {
    expect(routes.find(route => route.key === 'LHR-ZRH')).toEqual({
      key: 'LHR-ZRH',
      from: {
        iata: 'LHR',
        city: 'London',
        lat: expect.any(Number),
        lon: expect.any(Number),
      },
      to: {
        iata: 'ZRH',
        city: 'Zurich',
        lat: expect.any(Number),
        lon: expect.any(Number),
      },
      flights: 6,
      distanceKm: expect.closeTo(4725.5, 1),
    });
  });

  it('shapes an airport with its visits', () => {
    expect(airports.find(airport => airport.iata === 'ZRH')).toEqual({
      iata: 'ZRH',
      city: 'Zurich',
      lat: expect.any(Number),
      lon: expect.any(Number),
      visits: 20,
    });
  });

  it('carries no flight record or registry-only field', () => {
    const serialized = JSON.stringify({ routes, airports });

    for (const field of [
      'id',
      'flight',
      'flownOn',
      'flightNumber',
      'airline',
      'aircraft',
      'durationMinutes',
      'name',
      'country',
      'countryCode',
    ]) {
      expect(serialized).not.toContain(`"${field}"`);
    }
  });

  it('is empty for no legs', () => {
    expect(globeData([])).toEqual({ routes: [], airports: [] });
  });
});
