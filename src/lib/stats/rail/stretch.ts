import type { Feature, MultiLineString, Position } from 'geojson';

import type { LatLon } from '@/lib/geo/ch';
import {
  clipToBox,
  crossingTo,
  swissStop,
  type Crossing,
} from '@/lib/stats/rail/abroad';
import {
  OLD_ROUTES,
  oldRouteBetween,
  oldRoutesOn,
  type OldRoute,
} from '@/lib/stats/rail/old-routes';
import { rideStops } from '@/lib/stats/rail/stats';
import type { RailRideCoverage, RailStop } from '@/lib/stats/rail/types';

/**
 * The part of a line's geometry a ride went over, for the map. Pure, like the
 * rest of this folder, and run on the server: `/stats/stretches.geojson` slices
 * once per render rather than every browser once per visit.
 *
 * The geometry is `public/rail/lines.geojson`, a `MultiLineString` per line.
 * Its parts are not one ordered run. A junction where three ways meet ends
 * every part touching it, so a branch is a part of its own, sharing an
 * endpoint with the two trunk parts either side of it. Each part also runs
 * whichever way its first OSM way did, so nothing about a part's direction
 * says anything about the stops. Hence a graph, not an index into one array.
 */

/**
 * How far a stop may sit from its line's geometry and still be placed on it.
 * The train tolerance the pipeline matched the geometry with, in
 * `rail/src/match.ts`, so a stop the match accepted is never rejected here.
 */
export const OFF_LINE_M = 500;

/**
 * How close two part ends have to be to count as one junction. The
 * simplification keeps every endpoint, so at a real junction they coincide;
 * this only absorbs the rounding. A wider gap is one OSM has not mapped, and
 * is not bridged, the same as `rail/src/match/linemerge.ts` leaves it.
 */
export const JOIN_M = 50;

/** The IUGG mean radius, as in `rail/src/match/geo.ts`. */
const EARTH_RADIUS_M = 6_371_008.8;

const RADIANS = Math.PI / 180;

/** The precision of `lines.geojson`, so a cut point is no finer than the rest. */
const PRECISION = 1e5;

export type RailStretch = Feature<MultiLineString, { id: string }>;

export type Slice =
  | { ok: true; coordinates: Position[][] }
  | { ok: false; reason: string };

type Plane = (position: Position) => [number, number];

/**
 * Metres on a plane tangent at `origin`, for the reason `rail/src/match/geo.ts`
 * gives: exact enough over a ride, and everything asked of it is "nearest".
 */
function planeAt({ lat, lon }: LatLon): Plane {
  const scaleY = EARTH_RADIUS_M * RADIANS;
  const scaleX = scaleY * Math.cos(lat * RADIANS);

  return ([x, y]) => [(x - lon) * scaleX, (y - lat) * scaleY];
}

const round = (value: number) => Math.round(value * PRECISION) / PRECISION;

/** Where on the geometry a stop lands: a point on one segment of one part. */
interface Snap {
  part: number;
  segment: number;
  metres: number;
  position: Position;
}

function snap(parts: Position[][], plane: Plane, point: LatLon): Snap | null {
  const [px, py] = plane([point.lon, point.lat]);
  let best: Snap | null = null;

  for (const [partIndex, part] of parts.entries()) {
    for (let index = 1; index < part.length; index += 1) {
      const a = part[index - 1];
      const b = part[index];
      const [ax, ay] = plane(a);
      const [bx, by] = plane(b);
      const dx = bx - ax;
      const dy = by - ay;
      const length = dx * dx + dy * dy;
      const t =
        length === 0
          ? 0
          : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length));
      const metres = Math.hypot(ax + t * dx - px, ay + t * dy - py);

      if (best && best.metres <= metres) continue;

      best = {
        part: partIndex,
        segment: index - 1,
        metres,
        position: [
          round(a[0] + t * (b[0] - a[0])),
          round(a[1] + t * (b[1] - a[1])),
        ],
      };
    }
  }

  return best;
}

/** A step between two nodes. A `join` crosses from one part to another. */
interface Edge {
  to: number;
  metres: number;
  join: boolean;
}

/**
 * The geometry between two stops, as runs of track: one per part the ride
 * crossed, in the order it crossed them. Either stop order gives the same
 * track, walked the other way.
 *
 * Each stop is placed on every part near it, and the cut runs along the
 * shortest way between the two over the parts and their junctions. Not
 * `toCoverage`'s walk over the stops: two stops only fix the ends, and the
 * shortest track between them is the one a train takes, down a trunk and its
 * branches or along one track of a double-track line.
 *
 * Every part near it, not only the nearest: a double-track line is two
 * parallel parts that meet only at the termini, and a stop placed on one track
 * alone reaches a stop placed on the other only by way of a terminus. Near is
 * at most `JOIN_M` farther off than the nearest part: parallel tracks are
 * metres apart, and any wider would let a stop start down a branch it is not
 * on. A part that comes nearest at one of its ends does not pass the stop but
 * starts beside it, at a junction the nearest part reaches anyway, so it is
 * left out rather than let the cut skip the track to that junction.
 */
export function sliceLine(
  parts: Position[][],
  from: LatLon,
  to: LatLon,
): Slice {
  const plane = planeAt({
    lat: (from.lat + to.lat) / 2,
    lon: (from.lon + to.lon) / 2,
  });
  const onPartEnd = ({ part, position }: Snap) =>
    [parts[part][0], parts[part][parts[part].length - 1]].some(
      (end) => end[0] === position[0] && end[1] === position[1],
    );
  const candidates: Snap[][] = [];

  for (const [index, point] of [from, to].entries()) {
    const which = index === 0 ? 'from' : 'to';
    const snaps = parts.flatMap((part, partIndex) => {
      const placed = snap([part], plane, point);

      return placed ? [{ ...placed, part: partIndex }] : [];
    });

    if (snaps.length === 0) {
      return { ok: false, reason: 'the line has no geometry' };
    }

    const best = snaps.reduce((nearest, placed) =>
      placed.metres < nearest.metres ? placed : nearest,
    );

    if (best.metres > OFF_LINE_M) {
      return {
        ok: false,
        reason: `the ${which} stop is ${Math.round(best.metres)} m off the line`,
      };
    }

    const reach = Math.min(OFF_LINE_M, best.metres + JOIN_M);

    candidates.push(
      snaps.filter(
        (placed) =>
          placed === best || (placed.metres <= reach && !onPartEnd(placed)),
      ),
    );
  }

  const [starts, ends] = candidates;
  const positions: Position[] = [];
  const offsets: number[] = [];

  for (const part of parts) {
    offsets.push(positions.length);
    positions.push(...part);
  }

  const source = positions.push([from.lon, from.lat]) - 1;
  const sink = positions.push([to.lon, to.lat]) - 1;
  const startNodes = starts.map(({ position }) => positions.push(position) - 1);
  const endNodes = ends.map(({ position }) => positions.push(position) - 1);
  const edges: Edge[][] = positions.map(() => []);
  const distance = (a: number, b: number) => {
    const [ax, ay] = plane(positions[a]);
    const [bx, by] = plane(positions[b]);

    return Math.hypot(bx - ax, by - ay);
  };
  const link = (
    a: number,
    b: number,
    join = false,
    metres = distance(a, b),
  ) => {
    edges[a].push({ to: b, metres, join });
    edges[b].push({ to: a, metres, join });
  };

  for (const [partIndex, part] of parts.entries()) {
    for (let index = 1; index < part.length; index += 1) {
      link(offsets[partIndex] + index - 1, offsets[partIndex] + index);
    }
  }

  const partEnds = parts.flatMap((part, partIndex) =>
    part.length === 0
      ? []
      : [offsets[partIndex], offsets[partIndex] + part.length - 1],
  );

  for (const [index, a] of partEnds.entries()) {
    for (const b of partEnds.slice(index + 1)) {
      if (a !== b && distance(a, b) <= JOIN_M) link(a, b, true);
    }
  }

  for (const [stop, snaps, nodes] of [
    [source, starts, startNodes],
    [sink, ends, endNodes],
  ] as const) {
    for (const [index, { part, segment, metres }] of snaps.entries()) {
      link(stop, nodes[index], false, metres);
      link(nodes[index], offsets[part] + segment);
      link(nodes[index], offsets[part] + segment + 1);
    }
  }

  for (const [startIndex, start] of starts.entries()) {
    for (const [endIndex, end] of ends.entries()) {
      if (start.part === end.part && start.segment === end.segment) {
        link(startNodes[startIndex], endNodes[endIndex]);
      }
    }
  }

  const path = shortestPath(edges, source, sink);

  if (!path) {
    return { ok: false, reason: 'nothing connects the two stops on the line' };
  }

  const runs: Position[][] = [[positions[path[0].node]]];

  for (const { node, join } of path.slice(1, -1)) {
    const position = positions[node];
    const run = runs[runs.length - 1];
    const last = run[run.length - 1];

    if (join) runs.push([position]);
    else if (last[0] !== position[0] || last[1] !== position[1]) {
      run.push(position);
    }
  }

  const coordinates = runs.filter((run) => run.length > 1);

  if (coordinates.length === 0) {
    return { ok: false, reason: 'both stops land on the same point' };
  }

  return { ok: true, coordinates };
}

/**
 * Dijkstra, the steps after `from` up to and including `to`, or null when no
 * edge leads there. The frontier is scanned rather than heaped: a line's
 * geometry is a few hundred points, and the frontier of a tree a handful.
 */
function shortestPath(
  edges: Edge[][],
  from: number,
  to: number,
): { node: number; join: boolean }[] | null {
  const metres = new Map<number, number>([[from, 0]]);
  const cameFrom = new Map<number, { node: number; join: boolean }>();
  const done = new Set<number>();
  const frontier = new Set([from]);

  while (frontier.size > 0) {
    let at = -1;

    for (const node of frontier) {
      if (at === -1 || (metres.get(node) ?? 0) < (metres.get(at) ?? 0)) {
        at = node;
      }
    }

    frontier.delete(at);
    done.add(at);

    if (at === to) break;

    for (const edge of edges[at]) {
      if (done.has(edge.to)) continue;

      const via = (metres.get(at) ?? 0) + edge.metres;

      if (via < (metres.get(edge.to) ?? Infinity)) {
        metres.set(edge.to, via);
        cameFrom.set(edge.to, { node: at, join: edge.join });
        frontier.add(edge.to);
      }
    }
  }

  if (!done.has(to)) return null;

  const path: { node: number; join: boolean }[] = [];

  for (let node = to; node !== from; ) {
    const step = cameFrom.get(node);

    if (!step) return null;

    path.push({ node, join: step.join });
    node = step.node;
  }

  return path.reverse();
}

/** The length of a cut, in metres, to pick the shortest of several. */
function lengthOf(coordinates: Position[][]): number {
  const [lon, lat] = coordinates[0][0];
  const plane = planeAt({ lat, lon });

  return coordinates.reduce(
    (total, run) =>
      run.slice(1).reduce((sum, position, index) => {
        const [ax, ay] = plane(run[index]);
        const [bx, by] = plane(position);

        return sum + Math.hypot(bx - ax, by - ay);
      }, total),
    0,
  );
}

/** A stop a ride passed, placed. */
interface Placed {
  didok: string;
  position: LatLon;
}

/** Every line's track, and where each station is and which lines stop there. */
interface Network {
  geometry: ReadonlyMap<string, Position[][]>;
  linesAt: ReadonlyMap<string, ReadonlySet<string>>;
  stations: ReadonlyMap<string, LatLon>;
}

/**
 * The track between two stops next to each other on a ride's line: off the
 * line's own geometry when it reaches both, and otherwise off whichever other
 * line stopping at both gives the shortest cut. A train between two neighbouring
 * stops runs on the track any other train between them runs on, and the
 * shortest is the one an express takes, through a base tunnel rather than over
 * the old line, and down the one track a slower line has to itself.
 */
function cutLeg(
  from: Placed,
  to: Placed,
  lineId: string,
  { geometry, linesAt }: Network,
): Position[][] | null {
  const own = geometry.get(lineId);
  const ownSlice = own && sliceLine(own, from.position, to.position);

  if (ownSlice?.ok) return ownSlice.coordinates;

  let best: { coordinates: Position[][]; metres: number } | null = null;

  for (const other of linesAt.get(from.didok) ?? []) {
    const parts = geometry.get(other);

    if (other === lineId || !parts || !linesAt.get(to.didok)?.has(other)) {
      continue;
    }

    const slice = sliceLine(parts, from.position, to.position);

    if (!slice.ok) continue;

    const metres = lengthOf(slice.coordinates);

    if (!best || metres < best.metres) {
      best = { coordinates: slice.coordinates, metres };
    }
  }

  return best?.coordinates ?? null;
}

/**
 * How far along `passed` from `start`, up to `last`, the line's own geometry
 * reaches in one cut: the last stop it can be cut to, two or more stops on,
 * or null.
 */
function ownSpan(
  passed: Placed[],
  start: number,
  last: number,
  parts: Position[][] | undefined,
): { end: number; coordinates: Position[][] } | null {
  if (!parts) return null;

  for (let end = last; end > start + 1; end -= 1) {
    const slice = sliceLine(
      parts,
      passed[start].position,
      passed[end].position,
    );

    if (slice.ok) return { end, coordinates: slice.coordinates };
  }

  return null;
}

/**
 * The stations a leg passes: its two ends, or, on an old route, every station
 * of the route between them that has a position.
 */
function legStations(
  from: Placed,
  to: Placed,
  route: { stops: string[] } | null,
  stations: ReadonlyMap<string, LatLon>,
): Placed[] {
  if (!route) return [from, to];

  return route.stops.flatMap((didok) => {
    const position =
      didok === from.didok
        ? from.position
        : didok === to.didok
          ? to.position
          : stations.get(didok);

    return position ? [{ didok, position }] : [];
  });
}

/**
 * A stretch cut stop by stop, for when the line's own geometry cannot take it
 * whole: a line OSM does not map, or maps only in part, like the IC5 that
 * OSM ends at Lausanne. From each stop it keeps to its own track for as far
 * as that reaches, so a leg between two stops its own track misses by a few
 * hundred metres is not borrowed from a line that runs another way. Past
 * that, each leg between neighbouring stops comes from `cutLeg`, and a leg
 * nothing reaches is left out and named in `gaps`.
 *
 * A leg on one of `routes`, the old lines still open on the day of the ride,
 * is cut station by station off the route's `via` instead, and from `cutLeg`
 * only where `via` does not reach. No span of its own track runs past one.
 */
function cutByLegs(
  passed: Placed[],
  lineId: string,
  network: Network,
  routes: OldRoute[],
): { coordinates: Position[][]; gaps: string[] } {
  const coordinates: Position[][] = [];
  const gaps: string[] = [];
  const own = network.geometry.get(lineId);
  const oldLegs = passed.map((stop, index) =>
    index === 0
      ? null
      : oldRouteBetween(routes, passed[index - 1].didok, stop.didok),
  );

  for (let index = 0; index < passed.length - 1; ) {
    const route = oldLegs[index + 1];

    if (route) {
      const via = network.geometry.get(route.via);
      const along = legStations(
        passed[index],
        passed[index + 1],
        route,
        network.stations,
      );

      for (let step = 1; step < along.length; step += 1) {
        const from = along[step - 1];
        const to = along[step];
        const old = via && sliceLine(via, from.position, to.position);
        const leg = old?.ok
          ? old.coordinates
          : cutLeg(from, to, lineId, network);

        if (leg) coordinates.push(...leg);
        else gaps.push(`${from.didok} → ${to.didok}`);
      }

      index += 1;
      continue;
    }

    const nextOld = oldLegs.findIndex((leg, at) => at > index && leg !== null);
    const last = nextOld === -1 ? passed.length - 1 : nextOld - 1;
    const span = ownSpan(passed, index, last, own);

    if (span) {
      coordinates.push(...span.coordinates);
      index = span.end;
      continue;
    }

    const from = passed[index];
    const to = passed[index + 1];
    const leg = cutLeg(from, to, lineId, network);

    if (leg) coordinates.push(...leg);
    else gaps.push(`${from.didok} → ${to.didok}`);

    index += 1;
  }

  return { coordinates, gaps };
}

/**
 * The track a ride took past the border: from the Swiss stop it left from
 * towards the station abroad, along the line's own geometry and the crossing's
 * track, and only as far as the map reaches. A station farther than the track
 * goes is taken as the track's nearest point to it, so a train to Berlin runs
 * off the map's northern edge. Empty when there is no track to cut.
 */
function cutAbroad(
  { station, track = [] }: Crossing,
  border: LatLon,
  own: Position[][] = [],
): Position[][] {
  const parts = [...own, ...track];
  const toward = snap(parts, planeAt(border), station);

  if (!toward) return [];

  const [lon, lat] = toward.position;
  const slice = sliceLine(parts, border, { lat, lon });

  return slice.ok ? clipToBox(slice.coordinates) : [];
}

/** The rides over one stretch of one line, whichever way each went. */
interface Ridden {
  first: RailRideCoverage;
  fromDidok: string;
  toDidok: string;
  /** The old routes it passes still open on the day, the same for each ride. */
  routes: OldRoute[];
  rides: number;
}

const rideOf = ({ first: { ride }, rides }: Ridden) =>
  `ride ${ride.id} on ${ride.riddenOn}${rides > 1 ? ` and ${rides - 1} more` : ''}`;

const skip = (ridden: Ridden, reason: string) =>
  console.warn(
    `[stats/rail] skipping the stretch of ${rideOf(ridden)}: ${reason}`,
  );

/**
 * Segment rides to the track they covered, for the map to draw over the muted
 * network: one feature per stretch, however often and whichever way it was
 * ridden. A stretch is a line and two stops, cut in the stops' sorted order so
 * the track does not depend on which ride came first, and the features follow
 * the order their stretches first appear in. A whole-line ride has no
 * stretch: the map draws the line's own feature, which `wholeLineIds` names.
 *
 * A stretch is cut off its line's own geometry when that reaches both stops.
 * When it does not, it is cut stop by stop, borrowing the track of other
 * lines for the legs its own does not reach (see `cutByLegs`), and keeps its
 * line's id either way. So is a stretch ridden before a base tunnel opened
 * that passes it, over the line trains took then (see `./old-routes`): the
 * same stops ridden before and after are two stretches.
 *
 * Off the coverage, so every ride here already resolved against its line and
 * its stops. What can still go wrong is the geometry: a stop with no position,
 * or a stretch no line's track reaches. Each drops the stretch with one
 * warning, naming its first ride and how many more, the same as `toCoverage`
 * drops a ride. A leg nothing reaches leaves a gap in the stretch, with a
 * warning naming the leg. The rides still count towards the line's share.
 *
 * A Didok number listed twice on a line places the first stop to list it, the
 * same one `toCoverage` walks from. A station the line no longer calls at is
 * placed after another line's, and only the line's own geometry or an old route
 * can reach it.
 */
export function rideStretches(
  coverage: RailRideCoverage[],
  stops: RailStop[],
  geometry: ReadonlyMap<string, Position[][]>,
): RailStretch[] {
  const positions = new Map<string, LatLon | null>();
  const stopsByLine = new Map<string, RailStop[]>();
  const linesAt = new Map<string, Set<string>>();
  const stations = new Map<string, LatLon>();

  for (const stop of stops) {
    const { lineId, didok, lat, lon } = stop;
    const lineStops = stopsByLine.get(lineId);

    if (lineStops) lineStops.push(stop);
    else stopsByLine.set(lineId, [stop]);

    if (didok === null) continue;

    const lines = linesAt.get(didok);

    if (lines) lines.add(lineId);
    else linesAt.set(didok, new Set([lineId]));

    if (lat !== null && lon !== null && !stations.has(didok)) {
      stations.set(didok, { lat, lon });
    }

    const key = `${lineId} ${didok}`;

    if (positions.has(key)) continue;

    positions.set(key, lat === null || lon === null ? null : { lat, lon });
  }

  const byStretch = new Map<string, Ridden>();
  const routesPassed = new Map<string, OldRoute[]>();
  const oldRoutesPassed = (
    lineId: string,
    fromDidok: string,
    toDidok: string,
  ) => {
    const key = `${lineId} ${fromDidok} ${toDidok}`;
    const known = routesPassed.get(key);

    if (known) return known;

    const onLine = rideStops(
      stopsByLine.get(lineId) ?? [],
      fromDidok,
      toDidok,
    )?.flatMap(({ didok }) => (didok === null ? [] : [didok]));
    const didoks = onLine ?? [fromDidok, toDidok];
    const routes = OLD_ROUTES.filter(
      (route) =>
        (route.line === undefined || (route.line === lineId && !onLine)) &&
        didoks.some(
          (didok, index) =>
            index > 0 && oldRouteBetween([route], didoks[index - 1], didok),
        ),
    );

    routesPassed.set(key, routes);

    return routes;
  };

  for (const entry of coverage) {
    const { ride, line } = entry;

    if (ride.fromDidok === null || ride.toDidok === null) continue;

    const [fromDidok, toDidok] = [ride.fromDidok, ride.toDidok].sort();
    const routes = oldRoutesOn(
      ride.riddenOn,
      oldRoutesPassed(
        line.id,
        swissStop(line.id, fromDidok),
        swissStop(line.id, toDidok),
      ),
    );
    const key = [
      line.id,
      fromDidok,
      toDidok,
      ...routes.map(({ name }) => name),
    ].join(' ');
    const known = byStretch.get(key);

    if (known) known.rides += 1;
    else {
      byStretch.set(key, {
        first: entry,
        fromDidok,
        toDidok,
        routes,
        rides: 1,
      });
    }
  }

  const network: Network = { geometry, linesAt, stations };

  const stretches: RailStretch[] = [];
  const stretch = (id: string, coordinates: Position[][]) =>
    stretches.push({
      type: 'Feature',
      geometry: { type: 'MultiLineString', coordinates },
      properties: { id },
    });

  for (const ridden of byStretch.values()) {
    const { line } = ridden.first;
    const crossing =
      crossingTo(line.id, ridden.fromDidok) ??
      crossingTo(line.id, ridden.toDidok);
    const fromDidok = swissStop(line.id, ridden.fromDidok);
    const toDidok = swissStop(line.id, ridden.toDidok);
    const positionOf = (didok: string) =>
      positions.get(`${line.id} ${didok}`) ?? stations.get(didok);
    const from = positionOf(fromDidok);
    const to = positionOf(toDidok);

    if (!from || !to) {
      const unplaced = [!from && fromDidok, !to && toDidok]
        .filter(Boolean)
        .join(', ');

      skip(ridden, `${unplaced} has no position`);
      continue;
    }

    const beyond = crossing
      ? cutAbroad(
          crossing,
          crossing.border === fromDidok ? from : to,
          geometry.get(line.id),
        )
      : [];

    if (crossing && beyond.length === 0) {
      console.warn(
        `[stats/rail] leaving gaps in the stretch of ${rideOf(ridden)}: no track past ${crossing.border} to ${crossing.station.name}`,
      );
    }

    if (fromDidok === toDidok) {
      if (beyond.length > 0) stretch(line.id, beyond);
      else skip(ridden, `no track past ${crossing?.border ?? fromDidok}`);
      continue;
    }

    const { routes } = ridden;
    const onLine = rideStops(
      stopsByLine.get(line.id) ?? [],
      fromDidok,
      toDidok,
    );
    const ends = [
      { didok: fromDidok, position: from },
      { didok: toDidok, position: to },
    ];
    const passed = onLine
      ? onLine.flatMap(({ didok }) => {
          const position = didok && positions.get(`${line.id} ${didok}`);

          return didok && position ? [{ didok, position }] : [];
        })
      : routes.length > 0
        ? ends
        : [];
    const parts = geometry.get(line.id);
    const slice = parts && sliceLine(parts, from, to);

    if (slice?.ok && routes.length === 0) {
      stretch(line.id, [...slice.coordinates, ...beyond]);
      continue;
    }

    const { coordinates, gaps } = cutByLegs(passed, line.id, network, routes);

    if (coordinates.length === 0) {
      skip(
        ridden,
        !slice
          ? `${line.id} has no geometry`
          : slice.ok
            ? `${fromDidok} → ${toDidok}: no track on the old route`
            : `${fromDidok} → ${toDidok}: ${slice.reason}`,
      );
      continue;
    }

    if (gaps.length > 0) {
      console.warn(
        `[stats/rail] leaving gaps in the stretch of ${rideOf(ridden)}: no track for ${gaps.join(', ')}`,
      );
    }

    stretch(line.id, [...coordinates, ...beyond]);
  }

  return stretches;
}

/**
 * The lines at least one ride went the whole length of, once each. These the
 * map draws as before, feature and all, whatever else was ridden on them.
 */
export function wholeLineIds(coverage: RailRideCoverage[]): string[] {
  return [
    ...new Set(
      coverage
        .filter(({ ride }) => ride.fromDidok === null && ride.toDidok === null)
        .map(({ line }) => line.id),
    ),
  ];
}
