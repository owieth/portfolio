import type { Wurf } from '@/lib/wo-haere/geo/resolveHit';

/** A throw that landed in Muri bi Bärn, with any field replaced. */
export const preich = (über: Partial<Extract<Wurf, { art: 'preich' }>> = {}) =>
  ({
    art: 'preich',
    lat: 46.948,
    lon: 7.4474,
    gmeind: 'Muri bi Bärn',
    kanton: 'BE',
    gdeNr: 356,
    hoechi: 600,
    wasser: false,
    distanzKm: 50,
    richtig: 'im Oschte',
    ...über,
  }) satisfies Extract<Wurf, { art: 'preich' }>;
