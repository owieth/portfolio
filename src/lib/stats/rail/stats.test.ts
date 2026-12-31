import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  categoryProgress,
  currentNetwork,
  lineProgress,
  lineRidership,
  railTotals,
  rideLog,
  rideStops,
  stationsVisited,
  toCoverage,
} from '@/lib/stats/rail/stats';
import type {
  RailLine,
  RailRide,
  RailStop,
  RailStopVia,
} from '@/lib/stats/rail/types';

const line = (id: string, category: string): RailLine => ({
  id,
  displayName: id,
  category,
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
  didok: string | null,
  via: RailStopVia = 'backbone',
  junction: string | null = null,
): RailStop => ({
  lineId,
  sequence,
  stopName: `Stop ${didok ?? sequence}`,
  sloid: null,
  didok,
  lat: null,
  lon: null,
  via,
  junction,
  missingSince: null,
});

const S1 = line('test:S1', 'S');
const IR1 = line('test:IR1', 'IR');
const FUN1 = line('test:FUN1', 'FUN');
const LINES = [S1, IR1, FUN1];

/**
 * The trunk runs 1 to 6, with a detour at 3 and an extension at 6. After it:
 * a block off 2 (7, 8), a block off that block (9), and a block that shares
 * no stop with the line (10, 11).
 */
const S1_STOPS = [
  stop(S1.id, 1, '8500001'),
  stop(S1.id, 2, '8500002'),
  stop(S1.id, 3, '8500003', 'detour', '8500002'),
  stop(S1.id, 4, '8500004'),
  stop(S1.id, 5, '8500005'),
  stop(S1.id, 6, '8500006', 'extension', '8500005'),
  stop(S1.id, 7, '8500007', 'branch', '8500002'),
  stop(S1.id, 8, '8500008', 'branch', '8500002'),
  stop(S1.id, 9, '8500009', 'branch', '8500007'),
  stop(S1.id, 10, '8500010', 'branch'),
  stop(S1.id, 11, '8500011', 'branch'),
];

/** Shares 8500004 with the S1, and has one stop with no Didok number. */
const IR1_STOPS = [
  stop(IR1.id, 1, '8500004'),
  stop(IR1.id, 2, '8500020'),
  stop(IR1.id, 3, null),
];

const STOPS = [...S1_STOPS, ...IR1_STOPS];

let rideCount = 0;

const ride = (
  lineId: string,
  fromDidok: string | null = null,
  toDidok: string | null = null,
  riddenOn = '2026-09-24',
): RailRide => ({
  id: `ride-${(rideCount += 1)}`,
  lineId,
  riddenOn,
  fromDidok,
  toDidok,
});

const sequencesOf = (rides: RailRide[]) =>
  toCoverage(LINES, STOPS, rides).map(({ sequences }) => sequences);

const progressOf = (rides: RailRide[]) =>
  lineProgress(LINES, STOPS, toCoverage(LINES, STOPS, rides));

const progressFor = (rides: RailRide[], lineId: string) =>
  progressOf(rides).find(({ line: { id } }) => id === lineId);

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
});

describe('currentNetwork', () => {
  const GONE = { ...line('test:S9', 'S'), missingSince: '2026-12-31' };
  const goneStop = (sequence: number, didok: string, missingSince: string) => ({
    ...stop(GONE.id, sequence, didok),
    missingSince,
  });
  const GONE_STOPS = [
    goneStop(1, '8500001', '2026-12-31'),
    goneStop(2, '8500002', '2026-12-31'),
  ];

  it('leaves out a gone line nobody rode, and its stops', () => {
    expect(
      currentNetwork([...LINES, GONE], [...STOPS, ...GONE_STOPS], []),
    ).toEqual({ lines: LINES, stops: STOPS });
  });

  it('keeps a gone line that was ridden, with the stops it had', () => {
    const rides = [ride(GONE.id, '8500001', '8500002')];
    const network = currentNetwork([GONE], GONE_STOPS, rides);

    expect(network).toEqual({ lines: [GONE], stops: GONE_STOPS });
    expect(
      toCoverage(network.lines, network.stops, rides).map(
        ({ sequences }) => sequences,
      ),
    ).toEqual([[1, 2]]);
  });

  it('leaves out the stops a line that still runs has lost', () => {
    const lost = { ...stop(IR1.id, 4, '8500021'), missingSince: '2026-12-31' };

    expect(
      currentNetwork(LINES, [...STOPS, lost], [ride(IR1.id)]).stops,
    ).toEqual(STOPS);
  });

  it('leaves out the stops a gone line had lost before it went', () => {
    const lost = goneStop(3, '8500003', '2025-12-20');

    expect(
      currentNetwork([GONE], [...GONE_STOPS, lost], [ride(GONE.id)]).stops,
    ).toEqual(GONE_STOPS);
  });
});

describe('toCoverage', () => {
  it('covers every stop of a whole-line ride, branches and all', () => {
    expect(sequencesOf([ride(S1.id)])).toEqual([
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    ]);
  });

  it('covers the stops between the two ends of a segment', () => {
    expect(sequencesOf([ride(S1.id, '8500001', '8500004')])).toEqual([
      [1, 2, 3, 4],
    ]);
  });

  it('covers the same stops when the segment runs the other way', () => {
    expect(sequencesOf([ride(S1.id, '8500004', '8500001')])).toEqual([
      [1, 2, 3, 4],
    ]);
  });

  it('covers an extension past the end of the trunk', () => {
    expect(sequencesOf([ride(S1.id, '8500004', '8500006')])).toEqual([
      [4, 5, 6],
    ]);
  });

  it('leaves the trunk at the junction onto a branch', () => {
    expect(sequencesOf([ride(S1.id, '8500001', '8500008')])).toEqual([
      [1, 2, 7, 8],
    ]);
  });

  it('walks back through the junction rather than on down the sequence', () => {
    expect(sequencesOf([ride(S1.id, '8500008', '8500005')])).toEqual([
      [2, 3, 4, 5, 7, 8],
    ]);
  });

  it('follows a branch that leaves from another branch', () => {
    expect(sequencesOf([ride(S1.id, '8500009', '8500004')])).toEqual([
      [2, 3, 4, 7, 9],
    ]);
  });

  it('covers one stop when a segment starts and ends at it', () => {
    expect(sequencesOf([ride(S1.id, '8500004', '8500004')])).toEqual([[4]]);
  });

  it('walks within a block that shares no stop with its line', () => {
    expect(sequencesOf([ride(S1.id, '8500010', '8500011')])).toEqual([
      [10, 11],
    ]);
  });

  it('skips a ride on an unknown line, with a warning', () => {
    const unknown = ride('test:S99');

    expect(sequencesOf([unknown, ride(S1.id, '8500001', '8500002')])).toEqual(
      [[1, 2]],
    );
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(
      `[stats/rail] skipping ride ${unknown.id} on 2026-09-24: test:S99 is not a known line`,
    );
  });

  it('skips a ride from a stop no line has, with a warning', () => {
    const offLine = ride(S1.id, '8500001', '8500099');

    expect(sequencesOf([offLine])).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      `[stats/rail] skipping ride ${offLine.id} on 2026-09-24: 8500099 is not on test:S1`,
    );
  });

  it('keeps a ride to a station only other lines call at, covering nothing', () => {
    const offLine = ride(S1.id, '8500001', '8500020');

    expect(sequencesOf([offLine])).toEqual([[]]);
    expect(progressFor([offLine], S1.id)).toMatchObject({
      covered: 0,
      touched: true,
    });
    expect(warn).toHaveBeenCalledWith(
      `[stats/rail] counting no stops for ride ${offLine.id} on 2026-09-24: 8500020 is not on test:S1`,
    );
  });

  it('names both stops when neither is on the line', () => {
    const offLine = ride(S1.id, '8500098', '8500099');

    expect(sequencesOf([offLine])).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      `[stats/rail] skipping ride ${offLine.id} on 2026-09-24: 8500098, 8500099 is not on test:S1`,
    );
  });

  it('skips a ride between stops nothing connects, with a warning', () => {
    const disconnected = ride(S1.id, '8500001', '8500010');

    expect(sequencesOf([disconnected])).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      `[stats/rail] skipping ride ${disconnected.id} on 2026-09-24: nothing connects 8500001 and 8500010 on test:S1`,
    );
  });

  it('does not depend on the order the stops came in', () => {
    const rides = [ride(S1.id, '8500009', '8500004')];

    expect(
      toCoverage(LINES, [...STOPS].reverse(), rides).map(
        ({ sequences }) => sequences,
      ),
    ).toEqual(sequencesOf(rides));
  });
});

describe('rideStops', () => {
  const didoksOf = (fromDidok: string, toDidok: string) =>
    rideStops(S1_STOPS, fromDidok, toDidok)?.map(({ didok }) => didok);

  it('passes the stops in running order, back through a junction', () => {
    expect(didoksOf('8500008', '8500004')).toEqual([
      '8500008',
      '8500007',
      '8500002',
      '8500003',
      '8500004',
    ]);
  });

  it('runs from the stop the ride got on at', () => {
    expect(didoksOf('8500004', '8500001')).toEqual([
      '8500004',
      '8500003',
      '8500002',
      '8500001',
    ]);
  });

  it('is null for a stop the line does not have', () => {
    expect(rideStops(S1_STOPS, '8500001', '8599999')).toBeNull();
  });

  it('is null between two stops nothing connects', () => {
    expect(rideStops(S1_STOPS, '8500001', '8500010')).toBeNull();
  });
});

describe('rides abroad', () => {
  const EC = line('fernverkehr:EC:8500010-8501609', 'EC');
  const EC_STOPS = [
    stop(EC.id, 1, '8500010'),
    stop(EC.id, 2, '8507000'),
    stop(EC.id, 3, '8501605'),
    stop(EC.id, 4, '8501609'),
  ];
  const coverageOf = (rides: RailRide[]) => toCoverage([EC], EC_STOPS, rides);

  it('covers the Swiss stops up to the border, either way', () => {
    expect(
      coverageOf([
        ride(EC.id, '8507000', '8301700'),
        ride(EC.id, '8301700', '8507000'),
      ]).map(({ sequences }) => sequences),
    ).toEqual([
      [2, 3, 4],
      [2, 3, 4],
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('names the station abroad in the log', () => {
    const rides = [ride(EC.id, '8507000', '8301700')];
    const [entry] = rideLog(coverageOf(rides), EC_STOPS);

    expect(entry).toMatchObject({
      from: 'Stop 8507000',
      to: 'Milano Centrale',
    });
  });

  it('still drops a station abroad on a line that does not go there', () => {
    expect(
      toCoverage(LINES, STOPS, [ride(S1.id, '8500001', '8301700')]),
    ).toEqual([]);
  });
});

describe('lineProgress', () => {
  it('counts a stop two rides share once', () => {
    const progress = progressFor(
      [ride(S1.id, '8500001', '8500004'), ride(S1.id, '8500002', '8500005')],
      S1.id,
    );

    expect(progress).toMatchObject({
      stops: 11,
      covered: 5,
      share: 5 / 11,
      touched: true,
      complete: false,
    });
  });

  it('completes a line ridden end to end', () => {
    expect(progressFor([ride(S1.id)], S1.id)).toMatchObject({
      covered: 11,
      share: 1,
      touched: true,
      complete: true,
    });
  });

  it('completes a line its segments cover between them', () => {
    expect(
      progressFor(
        [
          ride(S1.id, '8500009', '8500006'),
          ride(S1.id, '8500001', '8500008'),
          ride(S1.id, '8500010', '8500011'),
        ],
        S1.id,
      ),
    ).toMatchObject({ covered: 11, complete: true });
  });

  it('lists a line nobody rode as untouched', () => {
    expect(progressFor([], IR1.id)).toEqual({
      line: IR1,
      stops: 3,
      covered: 0,
      share: 0,
      touched: false,
      complete: false,
    });
  });

  it('counts a stop with no Didok number towards the share', () => {
    expect(progressFor([ride(IR1.id)], IR1.id)).toMatchObject({
      covered: 3,
      complete: true,
    });
  });

  it('never completes a line with no stops', () => {
    expect(progressFor([ride(FUN1.id)], FUN1.id)).toMatchObject({
      stops: 0,
      covered: 0,
      share: 0,
      touched: true,
      complete: false,
    });
  });

  it('leaves out what a skipped ride would have covered', () => {
    expect(progressFor([ride(S1.id, '8500001', '8500099')], S1.id)).toMatchObject(
      { covered: 0, touched: false },
    );
  });

  it('keeps the order the lines came in', () => {
    expect(progressOf([]).map(({ line: { id } }) => id)).toEqual([
      S1.id,
      IR1.id,
      FUN1.id,
    ]);
  });
});

describe('stationsVisited', () => {
  it('counts a station on two lines once', () => {
    const coverage = toCoverage(LINES, STOPS, [
      ride(S1.id, '8500001', '8500004'),
      ride(IR1.id, '8500004', '8500020'),
    ]);

    expect(stationsVisited(STOPS, coverage).map(({ didok }) => didok)).toEqual(
      ['8500001', '8500002', '8500003', '8500004', '8500020'],
    );
  });

  it('leaves out a stop with no Didok number', () => {
    const coverage = toCoverage(LINES, STOPS, [ride(IR1.id)]);

    expect(stationsVisited(STOPS, coverage)).toEqual([
      { didok: '8500004', stopName: 'Stop 8500004', lat: null, lon: null },
      { didok: '8500020', stopName: 'Stop 8500020', lat: null, lon: null },
    ]);
  });
});

describe('categoryProgress and railTotals', () => {
  const rides = [
    ride(S1.id, '8500001', '8500004'),
    ride(S1.id, '8500002', '8500005'),
    ride(IR1.id),
    ride(FUN1.id),
    ride('test:S99'),
  ];
  const coverage = () => toCoverage(LINES, STOPS, rides);
  const progress = () => lineProgress(LINES, STOPS, coverage());

  it('sums each category from its lines', () => {
    expect(categoryProgress(progress())).toEqual([
      { category: 'FUN', lines: 1, touched: 1, complete: 0, stops: 0, covered: 0 },
      { category: 'IR', lines: 1, touched: 1, complete: 1, stops: 3, covered: 3 },
      { category: 'S', lines: 1, touched: 1, complete: 0, stops: 11, covered: 5 },
    ]);
  });

  it('orders categories by lines, then by name', () => {
    const lines = [...LINES, line('test:IR2', 'IR')];

    expect(
      categoryProgress(lineProgress(lines, STOPS, [])).map(
        ({ category }) => category,
      ),
    ).toEqual(['IR', 'FUN', 'S']);
  });

  it('totals the sum of the per-line results', () => {
    const lines = progress();
    const totals = railTotals(lines, stationsVisited(STOPS, coverage()));

    expect(totals).toEqual({ lines: 3, touched: 3, complete: 1, stations: 6 });
    expect(totals.touched).toBe(lines.filter((l) => l.touched).length);
    expect(totals.complete).toBe(lines.filter((l) => l.complete).length);
  });

  it('totals the sum of the categories', () => {
    const lines = progress();
    const totals = railTotals(lines, stationsVisited(STOPS, coverage()));
    const categories = categoryProgress(lines);
    const sum = (key: 'lines' | 'touched' | 'complete') =>
      categories.reduce((total, category) => total + category[key], 0);

    expect({
      lines: sum('lines'),
      touched: sum('touched'),
      complete: sum('complete'),
    }).toEqual({
      lines: totals.lines,
      touched: totals.touched,
      complete: totals.complete,
    });
  });
});

describe('lineRidership', () => {
  const ridershipOf = (rides: RailRide[]) => {
    const coverage = toCoverage(LINES, STOPS, rides);

    return lineRidership(lineProgress(LINES, STOPS, coverage), coverage);
  };

  it('counts every ride on a line, whole or stretch', () => {
    const [s1] = ridershipOf([
      ride(S1.id),
      ride(S1.id, '8500001', '8500004'),
      ride(S1.id, '8500001', '8500004'),
    ]);

    expect(s1).toMatchObject({ line: S1, rides: 3, complete: true });
  });

  it('keeps the coverage of the line alongside the count', () => {
    const [s1] = ridershipOf([
      ride(S1.id, '8500001', '8500002'),
      ride(S1.id, '8500001', '8500002'),
    ]);

    expect(s1).toMatchObject({ rides: 2, covered: 2, stops: 11 });
  });

  it('dates a line by its latest ride, whatever order they came in', () => {
    const [ir1] = ridershipOf([
      ride(IR1.id, null, null, '2026-03-01'),
      ride(IR1.id, null, null, '2026-07-12'),
      ride(IR1.id, null, null, '2025-11-30'),
    ]);

    expect(ir1.lastRiddenOn).toBe('2026-07-12');
  });

  it('leaves out lines never ridden', () => {
    const ridership = ridershipOf([ride(IR1.id)]);

    expect(ridership.map(({ line }) => line.id)).toEqual([IR1.id]);
  });

  it('does not count a skipped ride', () => {
    const [s1] = ridershipOf([
      ride(S1.id),
      ride(S1.id, '8500001', '8599999'),
    ]);

    expect(s1.rides).toBe(1);
  });

  it('puts the most ridden first, then the line further along', () => {
    const ridership = ridershipOf([
      ride(IR1.id, '8500004', '8500020'),
      ride(FUN1.id),
      ride(S1.id),
      ride(FUN1.id),
    ]);

    expect(ridership.map(({ line }) => line.id)).toEqual([
      FUN1.id,
      S1.id,
      IR1.id,
    ]);
  });

  it('breaks a tie in count and share by name', () => {
    const ridership = ridershipOf([ride(S1.id), ride(IR1.id)]);

    expect(ridership.map(({ line }) => line.id)).toEqual([IR1.id, S1.id]);
  });

  it('is empty with no rides', () => {
    expect(ridershipOf([])).toEqual([]);
  });
});

describe('rideLog', () => {
  const logOf = (rides: RailRide[]) =>
    rideLog(toCoverage(LINES, STOPS, rides), STOPS);

  it('names the stops a segment ran between, in the direction it ran', () => {
    const [entry] = logOf([ride(S1.id, '8500005', '8500002')]);

    expect(entry).toMatchObject({
      line: S1,
      from: 'Stop 8500005',
      to: 'Stop 8500002',
    });
  });

  it('names no stops for a whole-line ride', () => {
    const [entry] = logOf([ride(IR1.id)]);

    expect(entry).toMatchObject({ line: IR1, from: null, to: null });
  });

  it('names a shared station after the line the ride was on', () => {
    const renamed = STOPS.map((s) =>
      s.lineId === IR1.id && s.didok === '8500004'
        ? { ...s, stopName: 'On the IR1' }
        : s,
    );
    const rides = [ride(IR1.id, '8500004', '8500020')];
    const [entry] = rideLog(toCoverage(LINES, renamed, rides), renamed);

    expect(entry.from).toBe('On the IR1');
  });

  it('names a station the line no longer calls at after another line', () => {
    const [entry] = logOf([ride(S1.id, '8500001', '8500020')]);

    expect(entry).toMatchObject({ from: 'Stop 8500001', to: 'Stop 8500020' });
  });

  it('leaves out a skipped ride', () => {
    const log = logOf([ride('test:S99'), ride(IR1.id)]);

    expect(log.map(({ line }) => line.id)).toEqual([IR1.id]);
  });

  it('keeps the order the rides came in', () => {
    const rides = [ride(IR1.id), ride(S1.id), ride(FUN1.id)];

    expect(logOf(rides).map(({ ride: { id } }) => id)).toEqual(
      rides.map(({ id }) => id),
    );
  });
});
