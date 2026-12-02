import { describe, expect, it } from 'vitest';

import {
  AIRPORT_VISIT_TIERS,
  ROUTE_FLIGHT_TIERS,
  tierValue,
} from '@/lib/stats/flights/tiers';

describe('tierValue', () => {
  it('reads each count onto its step', () => {
    expect(tierValue(ROUTE_FLIGHT_TIERS, 1)).toBe(1);
    expect(tierValue(ROUTE_FLIGHT_TIERS, 2)).toBe(2.25);
    expect(tierValue(ROUTE_FLIGHT_TIERS, 9)).toBe(2.25);
    expect(tierValue(ROUTE_FLIGHT_TIERS, 10)).toBe(4);
    expect(tierValue(ROUTE_FLIGHT_TIERS, 400)).toBe(4);
  });

  it('falls back to the first tier below the first stop', () => {
    // Not reachable from the data — a ranked route has flown at least once —
    // but the first tier is the floor all the same.
    expect(tierValue(AIRPORT_VISIT_TIERS, 0)).toBe(2.5);
  });

  it('reads its tiers in ascending order', () => {
    for (const tiers of [ROUTE_FLIGHT_TIERS, AIRPORT_VISIT_TIERS]) {
      const stops = tiers.map(({ from }) => from);

      expect([...stops].sort((x, y) => x - y)).toEqual(stops);
    }
  });
});
