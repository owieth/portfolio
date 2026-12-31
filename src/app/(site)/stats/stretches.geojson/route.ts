import type { FeatureCollection } from 'geojson';

import { loadRailGeometry } from '@/lib/stats/rail/geometry';
import { loadRail } from '@/lib/stats/rail/query';
import { currentNetwork, toCoverage } from '@/lib/stats/rail/stats';
import { rideStretches } from '@/lib/stats/rail/stretch';

/**
 * A file rather than a function call per visitor. The reads go through the
 * same cached fetch as the page's, so it regenerates hourly with /stats, and
 * a read that fails then throws, which keeps the last good file.
 */
export const dynamic = 'force-static';

/** The track ridden between two stops, for the map on /stats to fetch. */
export async function GET() {
  const [rail, geometry] = await Promise.all([loadRail(), loadRailGeometry()]);
  const { lines, stops } = currentNetwork(rail.lines, rail.stops, rail.rides);
  const coverage = toCoverage(lines, stops, rail.rides);

  return Response.json({
    type: 'FeatureCollection',
    features: rideStretches(coverage, stops, geometry),
  } satisfies FeatureCollection);
}
