import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchFeed } from './fetch.ts';
import { archivePath } from './fetch/record.ts';

const raw = vi.hoisted(() => ({ dir: '' }));

vi.mock('./paths.ts', async original => ({
  ...(await original<typeof import('./paths.ts')>()),
  get RAW_DIR() {
    return raw.dir;
  },
}));

const run = promisify(execFile);
const MIRROR = { source: 'geops', year: null, dataset: null } as const;

const logged: string[] = [];

const log = (message: string): void => {
  logged.push(message);
};

let source: string;
let archive: Buffer;

/** The `if-none-match` of every request, in order; `null` for one without. */
let asked: (string | null)[];

/** The mirror: 304 to a request that names the current version, else `fresh`. */
function serve(fresh: () => Response): void {
  asked = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const known = new Headers(init.headers).get('if-none-match');
    asked.push(known);

    return known === '"one"' ? new Response(null, { status: 304 }) : fresh();
  });
}

function feed(): Response {
  return new Response(new Uint8Array(archive), {
    headers: {
      etag: '"one"',
      'last-modified': 'Mon, 21 Dec 2026 05:00:00 GMT',
    },
  });
}

beforeEach(async () => {
  logged.length = 0;
  raw.dir = await mkdtemp(join(tmpdir(), 'rail-fetch-'));
  source = await mkdtemp(join(tmpdir(), 'rail-fetch-source-'));
  await writeFile(join(source, 'agency.txt'), 'agency_id\n11\n');
  await run('zip', [
    '-qj',
    join(source, 'gtfs.zip'),
    join(source, 'agency.txt'),
  ]);
  archive = await readFile(join(source, 'gtfs.zip'));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(
    [raw.dir, source].map(dir => rm(dir, { force: true, recursive: true })),
  );
});

describe('fetchFeed from the mirror', () => {
  it('keeps the cached feed when the mirror says it is current', async () => {
    serve(feed);
    const first = await fetchFeed(MIRROR, log);
    const second = await fetchFeed(MIRROR, log);

    expect([first.cached, second.cached]).toEqual([false, true]);
    expect(second.id).toBe(first.id);
    expect(asked).toEqual([null, '"one"']);
  });

  it('downloads again when the archive went away since', async () => {
    serve(feed);
    const first = await fetchFeed(MIRROR, log);
    await rm(archivePath(first.dir));
    const second = await fetchFeed(MIRROR, log);

    expect(second.cached).toBe(false);
    expect(asked).toEqual([null, '"one"', null]);
    expect(logged).toContain(
      `the cached archive for ${first.id} is gone; downloading again`,
    );
    expect((await stat(archivePath(first.dir))).size).toBe(archive.length);
  });

  it('says what the mirror answered when that download fails', async () => {
    serve(feed);
    const first = await fetchFeed(MIRROR, log);
    await rm(archivePath(first.dir));
    serve(() => new Response(null, { status: 404, statusText: 'Not Found' }));

    await expect(fetchFeed(MIRROR, log)).rejects.toThrow(
      'https://gtfs.geops.ch/dl/gtfs_complete.zip answered 404 Not Found',
    );
  });
});
