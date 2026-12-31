/** What the steps share to say what they did. */

import { createHash } from 'node:crypto';
import { relative } from 'node:path';

import { RAIL_DIR } from './paths.ts';

export type Log = (message: string) => void;

/** How many names a line of the log lists before it trails off. */
const SHOWN = 5;

export function count(value: number): string {
  return value.toLocaleString('en-US');
}

export function plural(
  value: number,
  noun: string,
  many: string = `${noun}s`,
): string {
  return `${count(value)} ${value === 1 ? noun : many}`;
}

export function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/** A path as seen from `rail/`, which is how the log names a file. */
export function here(path: string): string {
  return relative(RAIL_DIR, path);
}

export function sample(names: readonly string[]): string {
  return `${names.slice(0, SHOWN).join(', ')}${names.length > SHOWN ? ', …' : ''}`;
}

/** One short hash over all rows, to compare two runs by one line of their logs. */
export function hashRows(rows: readonly string[]): string {
  const hash = createHash('sha256');

  for (const row of rows) {
    hash.update(`${row}\n`);
  }

  return hash.digest('hex').slice(0, 16);
}
