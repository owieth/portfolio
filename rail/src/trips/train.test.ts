import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { parseCsv } from '../diff/csv.ts';
import { RAIL_DIR } from '../paths.ts';
import { networkOf, readTrains } from './train.ts';

const read = (path: string) => readFileSync(path, 'utf8');
const LINES = parseCsv(read(join(RAIL_DIR, 'lines.csv')));
const STOPS = parseCsv(read(join(RAIL_DIR, 'line_stops.csv')));
const NETWORK = networkOf(LINES, STOPS);

const trains = (title: string, notes = '') => {
  const result = readTrains({ title, notes }, NETWORK);

  return result.ok ? result.legs.map(leg => leg.text) : result.reason;
};

describe('readTrains', () => {
  it.each([
    'IR75 Luzern – Zürich HB',
    'IR 75 Luzern - Zurich',
    'IR75: Lucerne -> Zürich HB',
    'IR75 luzern to zürich hb',
  ])('reads %s', title => {
    expect(trains(title)).toEqual(['IR75 Luzern → Zürich HB']);
  });

  it('reads a round trip as two rides', () => {
    expect(trains('IR70 Luzern ↔ Zug')).toEqual([
      'IR70 Luzern → Zug',
      'IR70 Zug → Luzern',
    ]);
  });

  it('reads a stop on the way as two rides on the line', () => {
    expect(trains('IR70 Luzern → Zug → Zürich HB')).toEqual([
      'IR70 Luzern → Zug',
      'IR70 Zug → Zürich HB',
    ]);
  });

  it('reads several trains from a title', () => {
    expect(trains('IR70 Luzern – Zürich, IC5 Zürich – Zürich Airport')).toEqual(
      ['IR70 Luzern → Zürich HB', 'IC5 Zürich HB → Zürich Flughafen'],
    );
  });

  it('takes the trains in the notes over the title, not on top of it', () => {
    expect(
      trains(
        'IR15 Luzern – Bern',
        'IR15 Luzern – Bern\nS9 Bern – Unterzollikofen',
      ),
    ).toEqual(['IR15 Luzern → Bern', 'S9 Bern → Unterzollikofen']);
  });

  it('ignores a remark in the notes', () => {
    expect(trains('IR15 Luzern – Bern', 'Lunch with Anna - 12:30')).toEqual([
      'IR15 Luzern → Bern',
    ]);
  });

  it('tells lines with one label apart by their stations', () => {
    expect(trains('S9 Bern – Unterzollikofen')).toHaveLength(1);
    expect(trains('S9 Luzern – Beinwil am See')).toHaveLength(1);
  });

  it('keeps the hyphen inside a station name', () => {
    expect(trains('EC Bellinzona – Arth-Goldau')).toEqual([
      'EC Bellinzona → Arth-Goldau',
    ]);
  });

  it.each([
    ['Dinner', 'names no train or flight'],
    ['Luzern – Zürich', 'names no train or flight'],
    ['IR99 Luzern – Zürich', 'names a line that is not in the catalog'],
    ['IR75 Luzern – Genève', 'names a station its line does not stop at'],
    ['IR75 Luzern – Luzern', 'names a station its line does not stop at'],
    [
      'IR75 Luzern Zürich',
      'needs both stations, as in "IR75 Luzern – Zürich HB"',
    ],
  ])('refuses %s', (title, reason) => {
    expect(trains(title)).toBe(reason);
  });

  it('refuses the whole event over one train it cannot place', () => {
    expect(
      trains('Biel', 'IR75 Luzern – Zürich HB\nIR99 Zürich HB – Biel'),
    ).toBe('names a line that is not in the catalog');
  });

  it('finds every ride logged by hand from its line and stations', () => {
    const seed = read(
      fileURLToPath(
        new URL(
          '../../../supabase/seeds/rail_rides_logged.sql',
          import.meta.url,
        ),
      ),
    );
    const names = new Map(STOPS.map(stop => [stop.didok, stop.stop_name]));
    const calls = new Set(STOPS.map(stop => `${stop.line_id} ${stop.didok}`));
    const labels = new Map(
      [...NETWORK.values()].flat().map(line => [line.id, line.name]),
    );
    const logged = [
      ...seed.matchAll(
        /^ {2}\('[^']+', '([^']+)', '[^']+', '(\d+)', '(\d+)'\)/gm,
      ),
    ].filter(([, line, from, to]) =>
      // Not a station abroad, nor one the line has stopped calling at since.
      [from, to].every(didok => calls.has(`${line} ${didok}`)),
    );

    expect(logged.length).toBeGreaterThan(470);

    for (const [, line, from, to] of logged) {
      const title = `${labels.get(line)} ${names.get(from)} – ${names.get(to)}`;
      const result = readTrains({ title, notes: '' }, NETWORK);

      expect(result, title).toMatchObject({
        ok: true,
        legs: [{ lineId: line, fromDidok: from, toDidok: to }],
      });
    }
  });
});
