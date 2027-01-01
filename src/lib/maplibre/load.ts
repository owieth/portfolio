import { preloadModule } from 'react-dom';

const FOLDER = `/maplibre/${process.env.MAPLIBRE_VERSION}`;
const MAPLIBRE_URL = `${FOLDER}/maplibre-gl.mjs`;
/** What the main module imports. */
const SHARED_URL = `${FOLDER}/maplibre-gl-shared.mjs`;

export type Maplibre = typeof import('maplibre-gl');

let loading: Promise<Maplibre> | null = null;

/**
 * MapLibre, fetched the first time a map is about to build.
 *
 * Imported statically, the library, about 287 KB gzipped, lands in the
 * initial JS of the page. Turbopack groups it with the page's other client
 * modules, and React hydrates a client component only once all of its chunks
 * have loaded, so everything grouped with it, down to the header's links on
 * /stats and the throw button on /play, waits on a download only the maps use.
 *
 * It is not bundled either. The worker, which `scripts/maplibre-worker.mjs`
 * copies into `public/maplibre/<version>/`, imports `./maplibre-gl-shared.mjs`
 * from beside itself, and a bundled copy of the library carries that same
 * module inlined, so a cold visit downloaded its ~146 KB gzipped twice.
 * Imported from the same directory, the main module resolves the same URL as
 * the worker.
 *
 * A bundled copy would not find its worker at all. MapLibre resolves it from
 * `import.meta.url`, which a bundler replaces with something that is no http
 * URL, and then runs with a worker that never answers: nothing throws and no
 * `error` event fires, raster tiles still draw, and vector tiles never parse.
 * It would need `setWorkerUrl`.
 *
 * The URL is a constant because TypeScript tries to resolve a string literal
 * as a module and fails.
 *
 * Every caller gets the same promise. A rejected promise is dropped, so the
 * next build asks again, though the browser may keep a failed module fetch
 * until the page reloads.
 */
export function loadMaplibre(): Promise<Maplibre> {
  if (!loading) preloadModule(SHARED_URL, { as: 'script' });
  loading ??= (
    import(
      /* turbopackIgnore: true */ /* webpackIgnore: true */ MAPLIBRE_URL
    ) as Promise<Maplibre>
  ).catch((error: unknown) => {
    loading = null;
    throw error;
  });

  return loading;
}
