import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchFeed } from './fetch.ts';
import { parseFetchOptions } from './fetch/options.ts';
import { archivePath } from './fetch/record.ts';

const raw = vi.hoisted(() => ({ dir: '' }));

vi.mock('./paths.ts', async original => ({
  ...(await original<typeof import('./paths.ts')>()),
  get RAW_DIR() {
    return raw.dir;
  },
}));

const run = promisify(execFile);

const RESOURCE =
  'https://data.opentransportdata.swiss/dataset/3d2c18f9-9ef1-463f-a249-5c67604efd74/resource/9febcd61-0a4b-446c-80a1-1924542f197d';
const DOWNLOAD = `${RESOURCE}/download/gtfs_fp2026_20260919.zip`;
const CATALOGUE = {
  '@context': {
    dcat: 'http://www.w3.org/ns/dcat#',
    dct: 'http://purl.org/dc/terms/',
  },
  '@graph': [
    {
      '@id': RESOURCE,
      '@type': 'dcat:Distribution',
      'dcat:downloadURL': { '@id': DOWNLOAD },
      'dcat:mediaType': 'application/zip',
      'dct:identifier': 'GTFS_FP2026_20260919.zip',
      'dct:issued': { '@value': '2026-09-21T09:30:44.369891+02:00' },
    },
  ],
};

let source: string;
let archive: Buffer;
let downloads: number;

/** The portal: always the same catalogue, and `answer` for the archive in it. */
function serve(answer: () => Response): void {
  downloads = 0;
  vi.stubGlobal('fetch', async (url: string) => {
    if (url !== DOWNLOAD) {
      return Response.json(CATALOGUE);
    }

    downloads += 1;
    // A constructed response has no URL, and the record keeps where it came from.
    return Object.defineProperty(answer(), 'url', { value: url });
  });
}

const whole = () => new Response(new Uint8Array(archive));

function fetchOnce() {
  const options = parseFetchOptions({ year: '2026' }, new Date(2026, 8, 22));

  if (!options.ok) {
    throw new Error(options.error);
  }

  return fetchFeed(options.value, () => {});
}

beforeEach(async () => {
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

describe('the feed cache', () => {
  it('unpacks a publication once and finds it again', async () => {
    serve(whole);
    const first = await fetchOnce();
    const second = await fetchOnce();

    expect([first.cached, second.cached]).toEqual([false, true]);
    expect(second.id).toBe('otd-fp2026-20260919');
    expect(downloads).toBe(1);
    expect(await readFile(join(second.gtfsDir, 'agency.txt'), 'utf8')).toBe(
      'agency_id\n11\n',
    );
  });

  it('downloads again when the archive went away since', async () => {
    serve(whole);
    const first = await fetchOnce();
    await rm(archivePath(first.dir));
    const second = await fetchOnce();

    expect(second.cached).toBe(false);
    expect(downloads).toBe(2);
    expect((await stat(archivePath(first.dir))).size).toBe(archive.length);
  });

  it('says what the portal answered when the download fails', async () => {
    serve(() => new Response(null, { status: 404 }));

    await expect(fetchOnce()).rejects.toThrow(`${DOWNLOAD} answered 404`);
  });
});
