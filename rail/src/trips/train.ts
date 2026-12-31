/**
 * `IR75 Luzern – Zürich HB` as rides on known lines.
 *
 * A ride needs its line named. Two stations alone fit one line only 64 times in
 * the 480 rides logged by hand up to December 2026; with the line, 473 do, and
 * all but one of the rest end at a station abroad that the catalog has no stop
 * for.
 */

import type { CsvRow } from '../diff/csv.ts';

interface Line {
  id: string;
  name: string;
  tripsPerWeek: number;
  /** Didok by `plain` stop name. */
  stops: Map<string, { didok: string; name: string }>;
}

/** Lines by the label a person types: `IR75`, `S9`, `EC`. */
export type Network = Map<string, Line[]>;

export interface TrainLeg {
  lineId: string;
  fromDidok: string;
  toDidok: string;
  text: string;
}

export type TrainRefusal =
  | 'names no train or flight'
  | 'names a line that is not in the catalog'
  | 'needs both stations, as in "IR75 Luzern – Zürich HB"'
  | 'names a station its line does not stop at';

export type TrainResult =
  { ok: true; legs: TrainLeg[] } | { ok: false; reason: TrainRefusal };

/** An unnumbered service's id ends in its termini, `fernverkehr:EC:8503000-8505307`. */
const UNNUMBERED = /^[^:]+:[A-Z]+:\d/;

const LINE_NUMBER = /^[A-Z]{1,4}\s?\d/;
const LINE_WORD = /^[A-Z]{1,4}\d*:?$/;

const BOTH_WAYS = /\s*(?:↔|⇄|⇆|<->)\s*/;
/** A plain hyphen needs its spaces: `Arth-Goldau` is one station. */
const ONE_WAY = /\s*(?:→|->|–|—)\s*|\s+(?:-|to|nach)\s+/;

/** What people write for the stations whose official name is longer. */
const EVERYDAY: Record<string, string> = {
  zurich: 'zurich hb',
  basel: 'basel sbb',
  biel: 'biel bienne',
  lucerne: 'luzern',
  geneva: 'geneve',
  'zurich airport': 'zurich flughafen',
};

function plain(name: string): string {
  return name
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .trim();
}

function labelOf(text: string): string {
  return text.replaceAll(/[\s:]/g, '').toUpperCase();
}

export function networkOf(lines: CsvRow[], stops: CsvRow[]): Network {
  const byId = new Map<string, Line>();
  const network: Network = new Map();

  for (const row of lines) {
    const id = row.id ?? '';
    const name = (UNNUMBERED.test(id) ? row.category : row.display_name) ?? '';
    const line = {
      id,
      name,
      tripsPerWeek: Number(row.trips_per_week ?? 0),
      stops: new Map(),
    };

    byId.set(id, line);
    network.set(labelOf(name), [...(network.get(labelOf(name)) ?? []), line]);
  }

  for (const { line_id: lineId, stop_name: name, didok } of stops) {
    if (lineId === null || name === null || didok === null) continue;

    byId.get(lineId)?.stops.set(plain(name), { didok, name });
  }

  return network;
}

function stopOn(line: Line, typed: string) {
  const name = plain(typed);
  const exact = line.stops.get(name) ?? line.stops.get(EVERYDAY[name] ?? name);

  if (exact || name === '') return exact;

  const longer = [...line.stops].filter(([stop]) =>
    stop.startsWith(`${name} `),
  );

  return longer.length === 1 ? longer[0][1] : undefined;
}

function resolve(lines: Line[], from: string, to: string): TrainLeg | null {
  // Several lines can share a label and a stretch: two ECs run Bellinzona to
  // Arth-Goldau. The one that runs most often is the likelier train.
  const [best] = lines
    .flatMap(line => {
      const start = stopOn(line, from);
      const end = stopOn(line, to);

      return start && end && start.didok !== end.didok
        ? [{ line, start, end }]
        : [];
    })
    .sort((a, b) => b.line.tripsPerWeek - a.line.tripsPerWeek);

  return best
    ? {
        lineId: best.line.id,
        fromDidok: best.start.didok,
        toDidok: best.end.didok,
        text: `${best.line.name} ${best.start.name} → ${best.end.name}`,
      }
    : null;
}

/** Null for text that is not about a train at all, such as a remark in the notes. */
function readSegment(segment: string, network: Network): TrainResult | null {
  const pair = segment.split(BOTH_WAYS);
  const places = pair.length === 2 ? pair : segment.split(ONE_WAY);
  const words = places[0].split(/\s+/);

  if (places.length < 2) {
    return LINE_NUMBER.test(segment)
      ? {
          ok: false,
          reason: 'needs both stations, as in "IR75 Luzern – Zürich HB"',
        }
      : null;
  }

  for (let count = words.length - 1; count > 0; count -= 1) {
    const lines = network.get(labelOf(words.slice(0, count).join('')));

    if (!lines) continue;

    const stations = [words.slice(count).join(' '), ...places.slice(1)];

    if (pair.length === 2) stations.push(stations[0]);

    const legs = stations
      .slice(1)
      .map((to, index) => resolve(lines, stations[index], to));

    return legs.every(leg => leg !== null)
      ? { ok: true, legs }
      : { ok: false, reason: 'names a station its line does not stop at' };
  }

  return LINE_NUMBER.test(segment) || LINE_WORD.test(words[0])
    ? { ok: false, reason: 'names a line that is not in the catalog' }
    : null;
}

function readText(text: string, network: Network): TrainResult | null {
  const results = text
    .split(/\n|;|\s\+\s|,\s*(?=[A-Z]{1,4}\s?\d*\s)/)
    .map(segment => segment.trim())
    .filter(segment => segment !== '')
    .map(segment => readSegment(segment, network))
    .filter(result => result !== null);
  const legs: TrainLeg[] = [];

  for (const result of results) {
    if (!result.ok) return result;
    legs.push(...result.legs);
  }

  return legs.length > 0 ? { ok: true, legs } : null;
}

/**
 * All of an event's trains or none: a day with one of its trains missing looks
 * complete, and would never be noticed. Trains in the notes replace the title,
 * so a title that sums the day up is not counted on top of it.
 */
export function readTrains(
  { title, notes }: { title: string; notes: string },
  network: Network,
): TrainResult {
  return (
    readText(notes, network) ??
    readText(title, network) ?? {
      ok: false,
      reason: 'names no train or flight',
    }
  );
}
