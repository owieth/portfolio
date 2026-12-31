import type { FeatureCollection, MultiLineString } from 'geojson';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadRailGeometry } from '@/lib/stats/rail/geometry';
import { loadRail } from '@/lib/stats/rail/query';
import type { RailLine, RailRide, RailStop } from '@/lib/stats/rail/types';

import { GET } from './route';

vi.mock('@/lib/stats/rail/geometry', () => ({ loadRailGeometry: vi.fn() }));
vi.mock('@/lib/stats/rail/query', () => ({ loadRail: vi.fn() }));

const line: RailLine = {
  id: 'test:S1',
  displayName: 'S1',
  category: 'S',
  networkRegion: 'test',
  operators: ['SBB'],
  terminalA: 'A',
  terminalB: 'C',
  trueTerminalA: 'A',
  trueTerminalB: 'C',
  seasonal: false,
  tripsPerWeek: 100,
  hasGeometry: true,
  missingSince: null,
};

const stops = [7, 7.1, 7.2].map((lon, index): RailStop => ({
  lineId: line.id,
  sequence: index + 1,
  stopName: `Stop ${index + 1}`,
  sloid: null,
  didok: `850000${index + 1}`,
  lat: 47,
  lon,
  via: 'backbone',
  junction: null,
  missingSince: null,
}));

const ride = (from: string | null, to: string | null): RailRide => ({
  id: `${from}-${to}`,
  lineId: line.id,
  riddenOn: '2026-12-31',
  fromDidok: from,
  toDidok: to,
});

const withRides = (...rides: RailRide[]) =>
  vi
    .mocked(loadRail)
    .mockResolvedValue({ configured: true, lines: [line], stops, rides });

const track = async () =>
  (await (await GET()).json()) as FeatureCollection<MultiLineString>;

beforeEach(() => {
  vi.mocked(loadRailGeometry).mockResolvedValue(
    new Map([[line.id, [stops.map(({ lon }) => [lon ?? 0, 47])]]]),
  );
});

describe('GET /stats/stretches.geojson', () => {
  it('serves the track between the stops of a ride', async () => {
    withRides(ride('8500001', '8500002'));

    expect(await track()).toEqual({
      type: 'FeatureCollection',
      features: [
        expect.objectContaining({
          properties: { id: line.id },
          geometry: {
            type: 'MultiLineString',
            coordinates: [
              [
                [7, 47],
                [7.1, 47],
              ],
            ],
          },
        }),
      ],
    });
  });

  it('leaves out a line ridden whole, which the map draws itself', async () => {
    withRides(ride(null, null));

    expect((await track()).features).toEqual([]);
  });

  it('is empty without Supabase', async () => {
    vi.mocked(loadRail).mockResolvedValue({
      configured: false,
      lines: [],
      stops: [],
      rides: [],
    });

    expect(await track()).toEqual({ type: 'FeatureCollection', features: [] });
  });

  it('fails with the read, so the last good file stays', async () => {
    vi.mocked(loadRail).mockRejectedValue(new Error('read failed'));

    await expect(GET()).rejects.toThrow('read failed');
  });
});
