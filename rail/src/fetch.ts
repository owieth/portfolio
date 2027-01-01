/**
 * Step one: get the Swiss GTFS feed onto disk, and record exactly which
 * publication it was.
 *
 * Two things make this more than a download. The zip URL changes with every
 * regeneration, so it has to be resolved at runtime rather than hardcoded. And
 * the archive is 256 MB, so a second run must cost nothing — otherwise every
 * later step is unaffordable to iterate on.
 *
 * There is no second source to fall back on. geOps converts the same publication,
 * but without the categories and the Didok numbers every later step is built on.
 */

import { mkdir, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';

import { here } from './log.ts';
import type { Log } from './log.ts';
import { RAW_DIR } from './paths.ts';
import { downloadArchive } from './fetch/archive.ts';
import { parseCatalogue } from './fetch/dcat.ts';
import type { Distribution } from './fetch/dcat.ts';
import { extractArchive } from './fetch/extract.ts';
import type { Entry } from './fetch/extract.ts';
import type { FetchOptions } from './fetch/options.ts';
import {
  archivePath,
  decideCache,
  gtfsPath,
  officialFeedId,
  readRecord,
  touchRecord,
  withoutQuery,
  writeRecord,
} from './fetch/record.ts';
import type { CacheState, FeedRecord } from './fetch/record.ts';

const PORTAL = 'https://data.opentransportdata.swiss';

/** The catalogue is 300 KB and should never hang; the archive legitimately takes minutes. */
const CATALOGUE_TIMEOUT_MS = 30_000;

const RETRY_DELAY_MS = 2_000;

export interface FetchedFeed {
  id: string;
  dir: string;
  gtfsDir: string;
  record: FeedRecord;
  cached: boolean;
}

function megabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** A 5xx or a dropped connection is worth one retry; a 4xx never is. */
async function fetchOnce(
  url: string,
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<Response> {
  const response = await fetch(url, { headers, signal });

  if (response.status >= 500) {
    throw new Error(
      `${url} answered ${response.status} ${response.statusText}`,
    );
  }

  return response;
}

async function fetchWithRetry(
  url: string,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<Response> {
  try {
    return await fetchOnce(url, headers, signal);
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
    return fetchOnce(url, headers, signal);
  }
}

async function fetchFromPortal(
  url: string,
  headers?: Record<string, string>,
  signal?: AbortSignal,
): Promise<Response> {
  try {
    return await fetchWithRetry(url, headers, signal);
  } catch (error) {
    throw new Error(
      `${url} failed; the portal may be down, so try again later`,
      { cause: error },
    );
  }
}

async function readCacheState(dir: string): Promise<CacheState> {
  const [archive, gtfs] = await Promise.all([
    stat(archivePath(dir)).catch(() => null),
    stat(gtfsPath(dir)).catch(() => null),
  ]);

  return {
    archiveBytes: archive?.isFile() ? archive.size : null,
    gtfsPresent: gtfs?.isDirectory() ?? false,
  };
}

/**
 * Streams the body into `<dir>/gtfs.zip`, then unpacks it. The declared size is
 * checked where the publisher gives one — `dcat:byteSize` is absent on some
 * distributions, and a short body that terminates cleanly would otherwise be
 * committed as if it were whole.
 */
async function store(
  dir: string,
  response: Response,
  declaredBytes: number | null,
  log: Log,
): Promise<{ bytes: number; sha256: string; entries: Entry[] }> {
  if (response.body === null) {
    throw new Error(`${response.url} returned no body`);
  }

  const expected =
    declaredBytes ?? (Number(response.headers.get('content-length')) || null);

  if (expected !== null) {
    log(
      `downloading ${megabytes(expected)} — this takes minutes on a home connection`,
    );
  }

  await mkdir(dir, { recursive: true });

  const body = Readable.fromWeb(response.body as ReadableStream);
  const { bytes, sha256 } = await downloadArchive(body, archivePath(dir));

  if (expected !== null && bytes !== expected) {
    throw new Error(
      `truncated transfer: expected ${expected} bytes, wrote ${bytes}; delete ${here(dir)} and rerun`,
    );
  }

  log(
    `wrote ${here(archivePath(dir))} — ${megabytes(bytes)}, sha256 ${sha256.slice(0, 12)}…`,
  );

  const entries = await extractArchive(archivePath(dir), gtfsPath(dir));
  log(`extracted ${entries.length} members into ${here(gtfsPath(dir))}`);

  await reportStaleFeeds(dir, log);

  return { bytes, sha256, entries };
}

/**
 * Every feed kept costs a quarter of a gigabyte plus its extraction, and a year
 * of refreshes adds up fast. Reported rather than deleted: throwing away someone
 * else's download is not a decision this pipeline gets to make on its own.
 */
async function reportStaleFeeds(current: string, log: Log): Promise<void> {
  const names = await readdir(RAW_DIR).catch(() => []);

  const archives = await Promise.all(
    names
      .map(name => join(RAW_DIR, name))
      .filter(dir => dir !== current)
      .map(dir => stat(archivePath(dir)).catch(() => null)),
  );

  const stale = archives.filter(archive => archive?.isFile() ?? false);

  if (stale.length === 0) {
    return;
  }

  const count = stale.length;
  const bytes = stale.reduce(
    (total, archive) => total + (archive?.size ?? 0),
    0,
  );

  log(
    `data/raw holds ${count} older feed${count === 1 ? '' : 's'}` +
      ` (${megabytes(bytes)} of archives); delete them when you are done`,
  );
}

export async function fetchFeed(
  { year, dataset }: FetchOptions,
  log: Log,
  now: Date = new Date(),
): Promise<FetchedFeed> {
  const page = `${PORTAL}/en/dataset/${dataset}`;

  // The .jsonld rendering rather than /api/3/action/package_show, which answers
  // 403 from nginx to every unauthenticated client. It 308s to /dataset_series/,
  // so the redirect must be followed — never `redirect: 'error'` here.
  const catalogUrl = `${page}.jsonld`;

  log(`resolving ${dataset} through the DCAT catalogue`);

  const response = await fetchFromPortal(
    catalogUrl,
    { accept: 'application/ld+json' },
    AbortSignal.timeout(CATALOGUE_TIMEOUT_MS),
  );

  if (!response.ok) {
    throw new Error(
      `${catalogUrl} answered ${response.status}; no such timetable year, or the portal is down and worth trying again later`,
    );
  }

  const publication = parseCatalogue(await response.json(), catalogUrl);
  const newest: Distribution = publication.newest;
  const feedId = officialFeedId(newest.feedYear, newest.feedDate);
  const dir = join(RAW_DIR, feedId);

  log(
    `newest publication ${newest.filename}, issued ${newest.issued.slice(0, 10)}` +
      (newest.declaredBytes === null
        ? ''
        : `, ${megabytes(newest.declaredBytes)}`),
  );

  const cached = await readRecord(dir);
  const decision = decideCache(
    cached,
    newest.resourceId,
    await readCacheState(dir),
  );

  if (decision === 'hit' && cached !== null) {
    log(`cache hit ${feedId} — downloaded ${cached.fetchedAt}, nothing to do`);
    return {
      id: feedId,
      dir,
      gtfsDir: gtfsPath(dir),
      record: await touchRecord(dir, cached, now),
      cached: true,
    };
  }

  const download = await fetchFromPortal(newest.downloadUrl);

  if (!download.ok) {
    throw new Error(
      `${newest.downloadUrl} answered ${download.status}; try again later`,
    );
  }

  const stored = await store(dir, download, newest.declaredBytes, log);
  const timestamp = now.toISOString();

  const record = await writeRecord(dir, {
    feedId,
    source: 'opentransportdata',
    timetableYear: year,
    dataset: {
      id: dataset,
      page,
      catalogUrl,
      uuid: publication.datasetUuid,
      validFrom: publication.validFrom,
      validTo: publication.validTo,
    },
    resource: {
      id: newest.resourceId,
      filename: newest.filename,
      issued: newest.issued,
      modified: newest.modified,
      declaredBytes: newest.declaredBytes,
      license: newest.license,
    },
    download: {
      url: newest.downloadUrl,
      finalUrl: withoutQuery(download.url),
      etag: download.headers.get('etag'),
      lastModified: download.headers.get('last-modified'),
      contentLength: Number(download.headers.get('content-length')) || null,
    },
    archive: { file: 'gtfs.zip', bytes: stored.bytes, sha256: stored.sha256 },
    entries: stored.entries,
    fetchedAt: timestamp,
    checkedAt: timestamp,
  });

  return { id: feedId, dir, gtfsDir: gtfsPath(dir), record, cached: false };
}
