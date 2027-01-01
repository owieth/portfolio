/**
 * Copies MapLibre's main module and its worker into `public/maplibre/`.
 *
 * MapLibre 6 ships both as ES modules that import `./maplibre-gl-shared.mjs`
 * relative to themselves. Side by side, the main module that `loadMaplibre`
 * imports and the worker it starts resolve that one URL, so the browser
 * downloads the shared code once.
 *
 * A bundler does not keep them that way: an emitted file keeps the relative
 * import but its sibling is never emitted alongside it, and the hashed
 * filenames would not match anyway. The files have to sit next to each other
 * under their own names, which is what `public/` is for.
 *
 * Run from `dev` and `build` rather than a `prebuild` hook, because pnpm does
 * not run pre/post scripts unless `enable-pre-post-scripts` is turned on.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const FILES = [
  'maplibre-gl.mjs',
  'maplibre-gl-worker.mjs',
  'maplibre-gl-shared.mjs',
];

const dist = dirname(
  createRequire(import.meta.url).resolve('maplibre-gl/dist/maplibre-gl.mjs'),
);
const out = join(process.cwd(), 'public', 'maplibre');

await mkdir(out, { recursive: true });
await Promise.all(
  FILES.map(file => copyFile(join(dist, file), join(out, file))),
);
