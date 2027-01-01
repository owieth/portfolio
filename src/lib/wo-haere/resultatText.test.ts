import { describe, expect, it } from 'vitest';

import type { DernaebeGrund, Wurf } from '@/lib/wo-haere/geo/resolveHit';
import { resultatText } from '@/lib/wo-haere/resultatText';
import { preich } from '@/lib/wo-haere/wurf.fixture';

const dernaebe = (grund: DernaebeGrund) =>
  ({
    art: 'dernaebe',
    grund,
    lat: 47.6,
    lon: 9.5,
  }) satisfies Extract<Wurf, { art: 'dernaebe' }>;

describe('resultatText', () => {
  it('reads a miss abroad', () => {
    expect(
      resultatText({
        wurf: dernaebe('usland'),
        ziuName: null,
        isPreich: false,
      }),
    ).toBe('Dernäbe! Ds Pfyl isch us der Schwyz gfloge. Das zäut nid — nomau!');
  });

  it('reads a hit on a destination', () => {
    expect(
      resultatText({ wurf: preich(), ziuName: 'Zytglogge', isPreich: true }),
    ).toBe('Preicht! Du gasch uf Zytglogge, Kanton Bärn');
  });

  it('reads a landing in a lake', () => {
    expect(
      resultatText({
        wurf: preich({ wasser: true, gmeind: 'Thunersee' }),
        ziuName: null,
        isPreich: false,
      }),
    ).toBe('Du landisch im Thunersee, Kanton Bärn');
  });

  it('leaves out an empty canton', () => {
    expect(
      resultatText({
        wurf: preich({ kanton: '' }),
        ziuName: null,
        isPreich: false,
      }),
    ).toBe('Du gasch uf Muri bi Bärn');
  });
});
