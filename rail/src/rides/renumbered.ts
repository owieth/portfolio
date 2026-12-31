/**
 * Lines a timetable change gave a new id, from the id a ride was logged on to
 * the one that train has now.
 *
 * A ride's own id is a hash that includes its line (see `./sql.ts`), and it
 * stays the hash of the line as first logged. So the seeds still insert nothing
 * twice into a database that holds the ride from before the change.
 *
 * Only lines with rides are listed. The December refresh adds to this list,
 * moves the rows in the seeds, and moves the live ones in a migration.
 */
export const RENUMBERED: Readonly<Record<string, string>> = {
  // Numbered on some days of 2026 only, next to the same train without one.
  'fernverkehr:EC6': 'fernverkehr:EC:8500010-8501609',
  'fernverkehr:TGV-612B': 'fernverkehr:TGV:8500010-8503000',
  // Renumbered in the 2027 timetable.
  'brienz-rothorn-bahn-ag:CC-7': 'brienz-rothorn-bahn-ag:CC-T7',
  'fernverkehr:IR-VAE': 'fernverkehr:IR32',
  'fernverkehr:IRLEX': 'fernverkehr:IR42',
  'fernverkehr:IRLIX': 'fernverkehr:IR85',
  'gornergratbahn:CC-48': 'gornergratbahn:CC-R48',
  'rigi-bahnen-ag:CC-81': 'rigi-bahnen-ag:CC-R81',
  'rigi-bahnen-ag:CC-82': 'rigi-bahnen-ag:CC-R82',
};

/** The id `lineId` has now, however many changes ago the ride was logged. */
export function currentLine(lineId: string): string {
  const next = RENUMBERED[lineId];

  return next === undefined ? lineId : currentLine(next);
}
