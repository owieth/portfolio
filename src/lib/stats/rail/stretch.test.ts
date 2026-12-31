import type { Position } from 'geojson';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RAIL_MAP_BOX } from '@/lib/stats/rail/bounds';
import {
  rideStretches,
  sliceLine,
  wholeLineIds,
} from '@/lib/stats/rail/stretch';
import type {
  RailLine,
  RailRide,
  RailRideCoverage,
  RailStop,
} from '@/lib/stats/rail/types';

/**
 * A line along the 47th parallel from 7.00 to 7.04, with a junction at 7.02
 * and a branch north from it to 47.02. Three parts, as the pipeline leaves a
 * junction: the trunk either side of it, and the branch. The east trunk part
 * is stored running west, against the stops, as a part may be.
 */
const WEST: Position[] = [
  [7, 47],
  [7.01, 47],
  [7.02, 47],
];
const EAST: Position[] = [
  [7.04, 47],
  [7.03, 47],
  [7.02, 47],
];
const BRANCH: Position[] = [
  [7.02, 47],
  [7.02, 47.01],
  [7.02, 47.02],
];
const PARTS = [WEST, EAST, BRANCH];

/**
 * A double-track line along the 47th parallel from 7.0 to 7.2, as the
 * pipeline leaves one: a part per track, 11 m apart and joined only at the
 * ends. The second track is stored running west, as a part may be.
 */
const T1: Position[] = [
  [7, 47],
  [7.1, 47],
  [7.2, 47],
];
const T2: Position[] = [
  [7.2, 47.0001],
  [7.1, 47.0001],
  [7, 47.0001],
];

const at = (lon: number, lat = 47) => ({ lat, lon });

/** The same track the other way round: the runs reversed, and each run too. */
const reversed = (coordinates: Position[][]) =>
  [...coordinates].reverse().map((run) => [...run].reverse());

const line = (id: string): RailLine => ({
  id,
  displayName: id,
  category: 'S',
  networkRegion: 'test',
  operators: ['SBB'],
  terminalA: 'A',
  terminalB: 'B',
  trueTerminalA: 'A',
  trueTerminalB: 'B',
  seasonal: false,
  tripsPerWeek: 100,
  hasGeometry: true,
  missingSince: null,
});

const stop = (
  lineId: string,
  sequence: number,
  didok: string,
  position: { lat: number; lon: number } | null,
): RailStop => ({
  lineId,
  sequence,
  stopName: `Stop ${didok}`,
  sloid: null,
  didok,
  lat: position?.lat ?? null,
  lon: position?.lon ?? null,
  via: 'backbone',
  junction: null,
  missingSince: null,
});

const S1 = line('test:S1');

const S1_STOPS = [
  stop(S1.id, 1, '8500001', at(7.005)),
  stop(S1.id, 2, '8500002', at(7.015)),
  stop(S1.id, 3, '8500003', at(7.035)),
  stop(S1.id, 4, '8500004', at(7.02, 47.015)),
  stop(S1.id, 5, '8500005', at(7.01, 47.01)),
  stop(S1.id, 6, '8500006', null),
];

const GEOMETRY = new Map([[S1.id, PARTS]]);

/**
 * A line OSM does not map, stopping where the S1 does, and a line that runs
 * between the S1's first two stops the long way, north round a loop.
 */
const IR1 = line('test:IR1');
const LOOP = line('test:LOOP');

const IR1_STOPS = [
  stop(IR1.id, 1, '8500001', at(7.005)),
  stop(IR1.id, 2, '8500002', at(7.015)),
  stop(IR1.id, 3, '8500003', at(7.035)),
];
const LOOP_STOPS = [
  stop(LOOP.id, 1, '8500001', at(7.005)),
  stop(LOOP.id, 2, '8500002', at(7.015)),
];
const LOOP_TRACK: Position[] = [
  [7.005, 47],
  [7.005, 47.05],
  [7.015, 47.05],
  [7.015, 47],
];

const BORROWING = new Map([...GEOMETRY, [LOOP.id, [LOOP_TRACK]]]);

let rideCount = 0;

/** Coverage as `toCoverage` would return it; the sequences go unread here. */
const covered = (
  fromDidok: string | null = null,
  toDidok: string | null = null,
  lineOf: RailLine = S1,
): RailRideCoverage => {
  const ride: RailRide = {
    id: `ride-${(rideCount += 1)}`,
    lineId: lineOf.id,
    riddenOn: '2026-09-24',
    fromDidok,
    toDidok,
  };

  return { ride, line: lineOf, sequences: [] };
};

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
});

describe('sliceLine', () => {
  it('cuts a straight segment between the two stops', () => {
    expect(sliceLine(PARTS, at(7.005), at(7.015))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.005, 47],
          [7.01, 47],
          [7.015, 47],
        ],
      ],
    });
  });

  it('cuts the same track when the segment runs the other way', () => {
    const forward = sliceLine(PARTS, at(7.005), at(7.035));
    const backward = sliceLine(PARTS, at(7.035), at(7.005));

    expect(forward.ok && backward.ok).toBe(true);
    if (!forward.ok || !backward.ok) return;

    expect(backward.coordinates).toEqual(reversed(forward.coordinates));
  });

  it('follows a part stored against the stops', () => {
    expect(sliceLine(PARTS, at(7.025), at(7.035))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.025, 47],
          [7.03, 47],
          [7.035, 47],
        ],
      ],
    });
  });

  it('crosses a branch junction from the trunk onto the branch', () => {
    expect(sliceLine(PARTS, at(7.005), at(7.02, 47.015))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.005, 47],
          [7.01, 47],
          [7.02, 47],
        ],
        [
          [7.02, 47],
          [7.02, 47.01],
          [7.02, 47.015],
        ],
      ],
    });
  });

  it('stays on the trunk through a junction rather than down the branch', () => {
    const slice = sliceLine(PARTS, at(7.005), at(7.035));

    expect(slice.ok && slice.coordinates.flat()).not.toContainEqual([
      7.02, 47.01,
    ]);
  });

  it('places a stop beside the track on the nearest point of it', () => {
    // About 110 m north of the line.
    expect(sliceLine(PARTS, at(7.005, 47.001), at(7.015))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.005, 47],
          [7.01, 47],
          [7.015, 47],
        ],
      ],
    });
  });

  it('cuts within one segment when both stops land on it', () => {
    expect(sliceLine(PARTS, at(7.002), at(7.008))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.002, 47],
          [7.008, 47],
        ],
      ],
    });
  });

  it('stays on one track of a double-track line', () => {
    // The west stop is nearest the second track, and the east stop the first.
    const west = at(7.05, 47.00012);
    const east = at(7.15, 47.00003);

    expect(sliceLine([T1, T2], west, east)).toEqual({
      ok: true,
      coordinates: [
        [
          [7.05, 47.0001],
          [7.1, 47.0001],
          [7.15, 47.0001],
        ],
      ],
    });
  });

  it('cuts the same track either way on a double-track line', () => {
    const west = at(7.05, 47.00012);
    const east = at(7.15, 47.00003);
    const forward = sliceLine([T1, T2], west, east);
    const backward = sliceLine([T1, T2], east, west);

    expect(forward.ok && backward.ok).toBe(true);
    if (!forward.ok || !backward.ok) return;

    expect(backward.coordinates).toEqual(reversed(forward.coordinates));
  });

  it('starts on the stop’s own part rather than at a junction beside it', () => {
    // 11 m south of the trunk and 23 m short of the junction, which is the
    // nearest point of both the east part and the branch.
    expect(sliceLine(PARTS, at(7.0197, 46.9999), at(7.035))).toEqual({
      ok: true,
      coordinates: [
        [
          [7.0197, 47],
          [7.02, 47],
        ],
        [
          [7.02, 47],
          [7.03, 47],
          [7.035, 47],
        ],
      ],
    });
  });

  it('refuses a stop lying off the geometry', () => {
    // Over a kilometre south of the line.
    expect(sliceLine(PARTS, at(7.005), at(7.015, 46.99))).toEqual({
      ok: false,
      reason: expect.stringMatching(/^the to stop is \d+ m off the line$/),
    });
  });

  it('does not bridge a gap between parts', () => {
    const gapped = [WEST, [[7.03, 47] as Position, [7.04, 47] as Position]];

    expect(sliceLine(gapped, at(7.005), at(7.035))).toEqual({
      ok: false,
      reason: 'nothing connects the two stops on the line',
    });
  });

  it('refuses a line with no track to place a stop on', () => {
    expect(sliceLine([], at(7.005), at(7.015))).toEqual({
      ok: false,
      reason: 'the line has no geometry',
    });
  });
});

describe('rideStretches', () => {
  it('draws one feature per stretch, keyed by line', () => {
    expect(
      rideStretches([covered('8500001', '8500002')], S1_STOPS, GEOMETRY),
    ).toEqual([
      {
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: [
            [
              [7.005, 47],
              [7.01, 47],
              [7.015, 47],
            ],
          ],
        },
        properties: { id: S1.id },
      },
    ]);
  });

  it('crosses a branch junction for a ride onto the branch', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500004')],
      S1_STOPS,
      GEOMETRY,
    );

    expect(stretch?.geometry.coordinates).toHaveLength(2);
  });

  it('leaves a whole-line ride to the line’s own feature', () => {
    expect(rideStretches([covered()], S1_STOPS, GEOMETRY)).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips a ride with a stop lying off the geometry, with a warning', () => {
    const ride = covered('8500004', '8500005');

    expect(rideStretches([ride], S1_STOPS, GEOMETRY)).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(
          `^\\[stats/rail\\] skipping the stretch of ride ${ride.ride.id} .*8500005: the to stop is \\d+ m off the line$`,
        ),
      ),
    );
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining(' more'));
  });

  it('leaves a gap for a leg no track reaches, with a warning', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500005')],
      S1_STOPS,
      GEOMETRY,
    );

    expect(stretch?.geometry.coordinates.flat()).toContainEqual([7.02, 47.015]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/leaving gaps .*: no track for 8500004 → 8500005$/),
    );
  });

  it('skips a ride with a stop that has no position, with a warning', () => {
    expect(
      rideStretches([covered('8500001', '8500006')], S1_STOPS, GEOMETRY),
    ).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('8500006 has no position'),
    );
  });

  it('draws to a station the line no longer calls at, off its own track', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500098')],
      [...S1_STOPS, stop('test:S2', 1, '8500098', at(7.03))],
      GEOMETRY,
    );

    expect(stretch?.properties.id).toBe(S1.id);
    expect(stretch?.geometry.coordinates.flat()).toContainEqual([7.03, 47]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips a station the line no longer calls at when its track misses it', () => {
    const elsewhere = stop('test:S2', 1, '8500098', at(7.5));

    expect(
      rideStretches(
        [covered('8500001', '8500098')],
        [...S1_STOPS, elsewhere],
        GEOMETRY,
      ),
    ).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/the to stop is \d+ m off the line$/),
    );
  });

  it('skips a ride on a line with no geometry, with a warning', () => {
    expect(
      rideStretches([covered('8500001', '8500002')], S1_STOPS, new Map()),
    ).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(`${S1.id} has no geometry`),
    );
  });

  it('keeps the other rides when one is skipped', () => {
    const stretches = rideStretches(
      [covered('8500004', '8500005'), covered('8500002', '8500003')],
      S1_STOPS,
      GEOMETRY,
    );

    expect(
      stretches.map(({ properties, geometry }) => [
        properties.id,
        geometry.coordinates[0][0],
      ]),
    ).toEqual([[S1.id, [7.015, 47]]]);
  });

  it('draws a stretch ridden many times once', () => {
    expect(
      rideStretches(
        [
          covered('8500002', '8500001'),
          covered('8500001', '8500002'),
          covered('8500001', '8500002'),
        ],
        S1_STOPS,
        GEOMETRY,
      ),
    ).toEqual([
      {
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: [
            [
              [7.005, 47],
              [7.01, 47],
              [7.015, 47],
            ],
          ],
        },
        properties: { id: S1.id },
      },
    ]);
  });

  it('keeps two stretches of one line apart', () => {
    expect(
      rideStretches(
        [covered('8500001', '8500002'), covered('8500002', '8500003')],
        S1_STOPS,
        GEOMETRY,
      ),
    ).toHaveLength(2);
  });

  it('warns once for a stretch skipped on several rides', () => {
    const first = covered('8500004', '8500005');

    expect(
      rideStretches([first, covered('8500005', '8500004')], S1_STOPS, GEOMETRY),
    ).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(
          `^\\[stats/rail\\] skipping the stretch of ride ${first.ride.id} on 2026-09-24 and 1 more: 8500004 → 8500005: the to stop is \\d+ m off the line$`,
        ),
      ),
    );
  });
});

describe('rideStretches, borrowing track', () => {
  it('cuts a line with no geometry stop by stop from a line that has some', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500003', IR1)],
      [...IR1_STOPS, ...S1_STOPS],
      GEOMETRY,
    );

    expect(stretch?.properties.id).toBe(IR1.id);
    expect(stretch?.geometry.coordinates[0][0]).toEqual([7.005, 47]);
    expect(stretch?.geometry.coordinates.at(-1)?.at(-1)).toEqual([7.035, 47]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('borrows the shortest of the lines stopping at both ends of a leg', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500002', IR1)],
      [...IR1_STOPS, ...LOOP_STOPS, ...S1_STOPS],
      BORROWING,
    );

    expect(stretch?.geometry.coordinates).toEqual([
      [
        [7.005, 47],
        [7.01, 47],
        [7.015, 47],
      ],
    ]);
  });

  it('keeps to its own track for a leg it reaches, however long', () => {
    const [stretch] = rideStretches(
      [covered('8500001', '8500003', LOOP)],
      [...LOOP_STOPS, stop(LOOP.id, 3, '8500003', at(7.035)), ...S1_STOPS],
      BORROWING,
    );

    expect(stretch?.properties.id).toBe(LOOP.id);
    expect(stretch?.geometry.coordinates[0]).toEqual(LOOP_TRACK);
  });

  it('cuts the same track whichever way the ride ran', () => {
    const [there] = rideStretches(
      [covered('8500001', '8500003', IR1)],
      [...IR1_STOPS, ...S1_STOPS],
      GEOMETRY,
    );
    const [back] = rideStretches(
      [covered('8500003', '8500001', IR1)],
      [...IR1_STOPS, ...S1_STOPS],
      GEOMETRY,
    );

    expect(back).toEqual(there);
  });

  it('keeps to its own track past a stop it misses, rather than borrow', () => {
    const S2 = line('test:S2');
    const SPUR = line('test:SPUR');
    const SPUR_TRACK: Position[] = [
      [7.005, 47],
      [7.005, 47.006],
      [7.015, 47.006],
    ];
    const [stretch] = rideStretches(
      [covered('8500001', '8500009', S2)],
      [
        stop(S2.id, 1, '8500001', at(7.005)),
        stop(S2.id, 2, '8500007', at(7.015, 47.006)),
        stop(S2.id, 3, '8500003', at(7.035)),
        stop(S2.id, 4, '8500009', at(7.04, 47.05)),
        stop(SPUR.id, 1, '8500001', at(7.005)),
        stop(SPUR.id, 2, '8500007', at(7.015, 47.006)),
      ],
      new Map([
        [S2.id, PARTS],
        [SPUR.id, [SPUR_TRACK]],
      ]),
    );
    const track = stretch?.geometry.coordinates.flat();

    expect(track).toContainEqual([7.035, 47]);
    expect(track).not.toContainEqual([7.005, 47.006]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/no track for 8500003 → 8500009$/),
    );
  });

  it('skips a stretch no line reaches, naming the missing geometry', () => {
    expect(
      rideStretches([covered('8500001', '8500003', IR1)], IR1_STOPS, GEOMETRY),
    ).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(`${IR1.id} has no geometry`),
    );
  });
});

describe('rideStretches, before a base tunnel', () => {
  /**
   * Bellinzona to Lugano, straight through the tunnel on the IC2's track, and
   * the long way round from Giubiasco on the S90's, the old line over the
   * Monte Ceneri.
   */
  const IC2 = line('test:IC2');
  const S90 = line('tilo:S90');
  const STOPS = [
    stop(IC2.id, 1, '8505213', at(7, 47)),
    stop(IC2.id, 2, '8505214', at(7, 46.995)),
    stop(IC2.id, 3, '8505300', at(7, 46.98)),
    stop(S90.id, 1, '8505214', at(7, 46.995)),
    stop(S90.id, 2, '8505216', at(7.01, 46.99)),
    stop(S90.id, 3, '8505300', at(7, 46.98)),
  ];
  const TUNNEL: Position[] = [
    [7, 47],
    [7, 46.98],
  ];
  const OVER: Position[] = [
    [7, 46.995],
    [7.01, 46.995],
    [7.01, 46.98],
    [7, 46.98],
  ];
  const TRACKS = new Map([
    [IC2.id, [TUNNEL]],
    [S90.id, [OVER]],
  ]);
  const on = (riddenOn: string): RailRideCoverage => {
    const entry = covered('8505213', '8505300', IC2);

    return { ...entry, ride: { ...entry.ride, riddenOn } };
  };

  it('draws a ride before the tunnel opened over the old line', () => {
    const [stretch] = rideStretches([on('2018-04-14')], STOPS, TRACKS);

    expect(stretch?.properties.id).toBe(IC2.id);
    expect(stretch?.geometry.coordinates.flat()).toContainEqual([7.01, 46.995]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('draws a ride since through the tunnel', () => {
    expect(
      rideStretches([on('2020-12-13')], STOPS, TRACKS)[0]?.geometry.coordinates,
    ).toEqual([TUNNEL]);
  });

  it('keeps the same stops ridden either side of the opening apart', () => {
    expect(
      rideStretches(
        [on('2018-04-14'), on('2021-05-01'), on('2018-07-14')],
        STOPS,
        TRACKS,
      ),
    ).toHaveLength(2);
  });
});

describe('rideStretches, to a station the line has dropped', () => {
  /** The IC5 from Yverdon on, and the IC1 that still goes round to Genève. */
  const IC5 = line('fernverkehr:IC5');
  const IC1 = line('test:IC1');
  const STOPS = [
    stop(IC5.id, 1, '8504200', at(7.02)),
    stop(IC5.id, 2, '8504221', at(7.04)),
    stop(IC1.id, 1, '8501008', at(7)),
    stop(IC1.id, 2, '8501037', at(7.01)),
    stop(IC1.id, 3, '8504200', at(7.02)),
  ];
  const TRACKS = new Map<string, Position[][]>([
    [
      IC5.id,
      [
        [
          [7.02, 47],
          [7.04, 47],
        ],
      ],
    ],
    [
      IC1.id,
      [
        [
          [7, 47],
          [7.02, 47],
        ],
      ],
    ],
  ]);
  const on = (riddenOn: string): RailRideCoverage => {
    const entry = covered('8501008', '8504221', IC5);

    return { ...entry, ride: { ...entry.ride, riddenOn } };
  };

  it('draws a ride from before along the way the line took then', () => {
    const [stretch] = rideStretches([on('2018-03-17')], STOPS, TRACKS);
    const track = stretch?.geometry.coordinates.flat();

    expect(stretch?.properties.id).toBe(IC5.id);
    expect(track).toContainEqual([7, 47]);
    expect(track).toContainEqual([7.04, 47]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('draws nothing for a ride since, with a warning', () => {
    expect(rideStretches([on('2026-12-13')], STOPS, TRACKS)).toEqual([]);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('leaves a ride between stops the line still has to its own track', () => {
    const [stretch] = rideStretches(
      [covered('8504200', '8504221', IC5)],
      STOPS,
      TRACKS,
    );

    expect(stretch?.geometry.coordinates).toEqual([
      [
        [7.02, 47],
        [7.04, 47],
      ],
    ]);
  });
});

describe('rideStretches, abroad', () => {
  const extent = (coordinates: Position[][]) => {
    const points = coordinates.flat();

    return {
      west: Math.min(...points.map(([lon]) => lon)),
      south: Math.min(...points.map(([, lat]) => lat)),
      north: Math.max(...points.map(([, lat]) => lat)),
    };
  };

  it('runs on past the border to the station abroad', () => {
    const EC = line('fernverkehr:EC:8500010-8501609');
    const [stretch] = rideStretches(
      [covered('8501605', '8301700', EC)],
      [
        stop(EC.id, 1, '8501605', at(7.88, 46.294)),
        stop(EC.id, 2, '8501609', at(7.988, 46.319)),
      ],
      new Map([
        [
          EC.id,
          [
            [
              [7.88, 46.294],
              [7.988, 46.319],
              [9.2045, 45.4864],
            ],
          ] as Position[][],
        ],
      ]),
    );

    expect(stretch?.properties.id).toBe(EC.id);
    expect(stretch?.geometry.coordinates.flat()).toContainEqual([7.88, 46.294]);
    expect(stretch?.geometry.coordinates.flat()).toContainEqual([
      9.2045, 45.4864,
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stops at the edge of the map', () => {
    const TGV = line('fernverkehr:TGV:8500010-8503000');
    const [stretch] = rideStretches(
      [covered('8500010', '8768600', TGV)],
      [stop(TGV.id, 1, '8500010', at(7.5896, 47.5474))],
      new Map([
        [
          TGV.id,
          [
            [
              [7.5896, 47.5474],
              [2.3739, 48.8443],
            ],
          ] as Position[][],
        ],
      ]),
    );

    expect(extent(stretch?.geometry.coordinates ?? []).west).toBeCloseTo(
      RAIL_MAP_BOX.west,
      4,
    );
  });

  it('takes the TGV from Basel towards Paris without geometry of its own', () => {
    const TGV = line('fernverkehr:TGV:8500010-8503000');
    const [stretch] = rideStretches(
      [covered('8500010', '8768600', TGV)],
      [stop(TGV.id, 1, '8500010', at(7.5896, 47.5474))],
      new Map(),
    );

    expect(stretch?.geometry.coordinates[0][0][0]).toBeCloseTo(7.59, 2);
    expect(extent(stretch?.geometry.coordinates ?? []).west).toBeCloseTo(
      RAIL_MAP_BOX.west,
      4,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('takes a line without geometry abroad on the crossing’s track', () => {
    const ICE = line('fernverkehr:ICE:8500090-8507492');
    const [stretch] = rideStretches(
      [covered('8500090', '8011160', ICE)],
      [stop(ICE.id, 1, '8500090', at(7.6069, 47.5673))],
      new Map(),
    );
    const { south, north } = extent(stretch?.geometry.coordinates ?? []);

    expect(south).toBeLessThan(47.6);
    expect(north).toBeGreaterThan(49.7);
    expect(north).toBeLessThanOrEqual(RAIL_MAP_BOX.north);
  });
});

describe('wholeLineIds', () => {
  it('names each line ridden end to end once', () => {
    const IR1 = line('test:IR1');

    expect(
      wholeLineIds([
        covered(),
        covered(),
        covered('8500001', '8500002'),
        covered('8500001', '8500002', IR1),
      ]),
    ).toEqual([S1.id]);
  });
});
