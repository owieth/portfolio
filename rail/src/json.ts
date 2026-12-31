/** What the hand-written files in `data/` are read and checked with. */

import { readFile } from 'node:fs/promises';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/** `parse` gets the path too, so its errors can name the file. */
export async function loadJson<T>(
  path: string,
  parse: (json: unknown, source: string) => T,
): Promise<T> {
  const text = await readFile(path, 'utf8');

  let json: unknown;

  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} is not valid JSON`, { cause: error });
  }

  return parse(json, path);
}
