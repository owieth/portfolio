'use client';

import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type RefObject,
} from 'react';
// Types only. The library itself comes from `loadMaplibre`, and one value
// import here would bundle it back into the page's first scripts.
import type { Map as MlMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import { track } from '@/lib/analytics/track';
import { loadMaplibre, type Maplibre } from '@/lib/maplibre/load';
import { CH_BOUNDS, distanceKm, type LatLon } from '@/lib/wo-haere/geo/ch';
import {
  CH_ROOM,
  creditsFor,
  styleFor,
  wandcharteOptions,
} from '@/lib/wo-haere/maplibre/options';
import {
  SWISSTOPO_LAYER_ID,
  SWISSTOPO_SOURCE,
  SWISSTOPO_SOURCE_ID,
} from '@/lib/wo-haere/maplibre/styles';
import type { Aasicht, WurfEintrag } from '@/lib/wo-haere/types';
import { prefersReducedMotion } from '@/lib/wo-haere/motion';

const CH_FIT: [[number, number], [number, number]] = [
  [CH_BOUNDS.west, CH_BOUNDS.south],
  [CH_BOUNDS.east, CH_BOUNDS.north],
];

export interface WandcharteHandle {
  /**
   * Screen pixel to coordinate. Returns null when the pixel is not on the
   * globe at all — on a sphere the far side of the planet also unprojects to
   * a coordinate, so the result is round-tripped and rejected if it does not
   * land back on the same pixel. Waits for a map that is still being built,
   * and rejects when there is none to wait for.
   */
  pixelZuOrt(x: number, y: number): Promise<LatLon | null>;
  /**
   * Coordinate to screen pixel. Returns null when the coordinate is on the far
   * side of the globe — projecting it still yields a pixel inside the globe
   * disc, so the pixel is unprojected and rejected if it does not land back
   * near the coordinate.
   */
  ortZuPixel(ort: LatLon): { x: number; y: number } | null;
  /** Flies there, as soon as there is a map. */
  zeigOrt(ort: LatLon): void;
  container(): HTMLDivElement | null;
}

interface WandcharteProps {
  aasicht: Aasicht;
  wuerf: WurfEintrag[];
  ref: RefObject<WandcharteHandle | null>;
  /** Fires once the map can project coordinates. */
  onZwaeg?: () => void;
}

type StyleMode = 'papier' | 'wäut';

/** Per-map-instance state, so a replaced map never inherits stale readiness. */
interface MapCtx {
  map: MlMap;
  Marker: typeof Marker;
  styleMode: StyleMode;
  styleZwaeg: boolean;
}

const styleModeFor = (aasicht: Aasicht): StyleMode =>
  aasicht === 'charte' ? 'papier' : 'wäut';

interface MapEvents {
  onStyleLoad: () => void;
  onEngage: () => void;
  onLoad: () => void;
}

/** `map.remove()` releases the listeners along with the map. */
function openMap(
  maplibre: Maplibre,
  container: HTMLDivElement,
  aasicht: Aasicht,
  { onStyleLoad, onEngage, onLoad }: MapEvents,
): MapCtx {
  const map = new maplibre.Map({ container, ...wandcharteOptions(aasicht) });
  const ctx: MapCtx = {
    map,
    Marker: maplibre.Marker,
    styleMode: styleModeFor(aasicht),
    styleZwaeg: false,
  };
  map.on('style.load', () => {
    ctx.styleZwaeg = true;
    onStyleLoad();
  });
  map.on('mousedown', onEngage);
  map.on('touchstart', onEngage);
  map.on('wheel', onEngage);
  map.once('load', onLoad);
  return ctx;
}

function ortAmPixel(map: MlMap, x: number, y: number): LatLon | null {
  const lngLat = map.unproject([x, y]);
  if (!Number.isFinite(lngLat.lat) || !Number.isFinite(lngLat.lng)) return null;
  if (Math.abs(lngLat.lat) > 90) return null;

  // Round-trip guard: on the globe, pixels beyond the horizon still
  // unproject, but they do not project back to where they came from.
  const back = map.project(lngLat);
  if (Math.hypot(back.x - x, back.y - y) > 2) return null;

  return { lat: lngLat.lat, lon: lngLat.lng };
}

function pixelVomOrt(map: MlMap, ort: LatLon): { x: number; y: number } | null {
  const p = map.project([ort.lon, ort.lat]);
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;

  // Far-side guard: on the globe, unproject returns the near-side point
  // under a pixel, so a coordinate behind the horizon comes back elsewhere.
  const back = map.unproject(p);
  if (distanceKm({ lat: back.lat, lon: back.lng }, ort) > 1) return null;

  return { x: p.x, y: p.y };
}

export default function Wandcharte({
  aasicht,
  wuerf,
  ref,
  onZwaeg,
}: WandcharteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<Marker[]>([]);
  const rotationRef = useRef<number | null>(null);
  // First user touch of the globe, tracked once for the component's lifetime.
  const hasEngagedRef = useRef(false);
  // Read inside map callbacks, which outlive any single render.
  const aasichtRef = useRef<Aasicht>(aasicht);
  const wuerfRef = useRef<WurfEintrag[]>(wuerf);
  const ctxRef = useRef<MapCtx | null>(null);
  /** Resolves to null when the map could not be built. */
  const bauRef = useRef<Promise<MlMap | null>>(null);
  // Held in a ref so the map is never rebuilt just because the callback changed.
  const onZwaegRef = useRef(onZwaeg);
  useEffect(() => {
    onZwaegRef.current = onZwaeg;
  }, [onZwaeg]);

  const stopRotation = useCallback(() => {
    if (rotationRef.current !== null) {
      cancelAnimationFrame(rotationRef.current);
      rotationRef.current = null;
    }
  }, []);

  // The first mousedown/touchstart/wheel that halts the idle spin: a genuine
  // user engagement, reported once. `stopRotation` also fires programmatically
  // (zeigOrt, view changes, cleanup), so tracking lives here, not in it.
  const engage = useCallback(() => {
    stopRotation();
    if (hasEngagedRef.current) return;
    hasEngagedRef.current = true;
    track({ name: 'map_engaged' });
  }, [stopRotation]);

  /** Slow idle spin on the globe, paused as soon as the user grabs it. */
  const startRotation = useCallback(
    (map: MlMap) => {
      stopRotation();
      if (prefersReducedMotion()) return;
      const tick = () => {
        if (!map.isMoving()) {
          const center = map.getCenter();
          center.lng += 0.02;
          map.setCenter(center);
        }
        rotationRef.current = requestAnimationFrame(tick);
      };
      rotationRef.current = requestAnimationFrame(tick);
    },
    [stopRotation],
  );

  useImperativeHandle(ref, () => ({
    async pixelZuOrt(x, y) {
      const map = await bauRef.current;
      if (!map) throw new Error('There is no map to look the pixel up on');
      return ortAmPixel(map, x, y);
    },
    ortZuPixel(ort) {
      const map = ctxRef.current?.map;
      return map ? pixelVomOrt(map, ort) : null;
    },
    async zeigOrt(ort) {
      const map = await bauRef.current;
      if (!map) return;
      stopRotation();
      const target = {
        center: [ort.lon, ort.lat] as [number, number],
        zoom: 11,
      };
      if (prefersReducedMotion()) map.jumpTo(target);
      else map.flyTo({ ...target, duration: 1800 });
    },
    container: () => containerRef.current,
  }));

  /**
   * Brings the style in line with the selected view mode.
   *
   * `setProjection`, `addSource` and `addLayer` all throw "Style is not done
   * loading" before the style is ready, so this only runs once the map has
   * reported `style.load`. Readiness is tracked per map instance rather than
   * with `isStyleLoaded()`, which never returns true for the world style even
   * after it has fully rendered.
   */
  const syncStyle = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || !ctx.styleZwaeg) return;
    const { map } = ctx;

    const chugele = aasichtRef.current !== 'charte';
    const wanted = chugele ? 'globe' : 'mercator';
    if (map.getProjection()?.type !== wanted) {
      map.setProjection({ type: wanted });
    }
    if (!chugele) return;

    // The globe modes share the world style, with swisstopo layered on top so
    // that zooming into Switzerland lands on the Landeskarte. `minzoom` does
    // the reveal: below it a single swisstopo tile spans far more than
    // Switzerland and its blank margins smear a white blob over the globe.
    if (!map.getSource(SWISSTOPO_SOURCE_ID)) {
      map.addSource(SWISSTOPO_SOURCE_ID, SWISSTOPO_SOURCE);
    }
    if (!map.getLayer(SWISSTOPO_LAYER_ID)) {
      map.addLayer({
        id: SWISSTOPO_LAYER_ID,
        type: 'raster',
        source: SWISSTOPO_SOURCE_ID,
        minzoom: 6,
      });
    }
  }, []);

  /** Moves the camera to what the view mode shows, on the style it needs. */
  const richtUus = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const { map } = ctx;

    const aasicht = aasichtRef.current;
    stopRotation();

    const styleMode = styleModeFor(aasicht);
    if (ctx.styleMode !== styleMode) {
      ctx.styleMode = styleMode;
      // A swap invalidates readiness; `style.load` re-runs the sync.
      ctx.styleZwaeg = false;
      map.setStyle(styleFor(aasicht));
    }
    syncStyle();

    const reduced = prefersReducedMotion();

    if (aasicht === 'charte') {
      map.setMaxBounds(CH_ROOM);
      map.fitBounds(CH_FIT, { padding: 24, duration: reduced ? 0 : 900 });
      return;
    }

    map.setMaxBounds(null);

    if (aasicht === 'chugele') {
      map.easeTo({
        center: [8.2, 46.8],
        zoom: 2.2,
        duration: reduced ? 0 : 900,
      });
      startRotation(map);
      return;
    }

    // Aaflug: hang on the globe for a moment, then dive into Switzerland.
    // Crossing the raster layer's minzoom reveals the Landeskarte on the way.
    // End on Charte's framing (derived from CH_FIT, so it tracks the viewport
    // aspect ratio) rather than a fixed zoom — a fixed zoom settles wide enough
    // that the swisstopo coverage edge creeps into frame as a cream band.
    const ziu = map.cameraForBounds(CH_FIT, { padding: 24 });
    const center = ziu?.center ?? ([8.2, 46.8] as [number, number]);
    const zoom = ziu?.zoom ?? 7.2;
    if (reduced) {
      map.jumpTo({ center, zoom });
      return;
    }
    map.jumpTo({ center: [8.2, 46.8], zoom: 1.8 });
    map.flyTo({
      center,
      zoom,
      duration: 4200,
      essential: true,
    });
  }, [startRotation, stopRotation, syncStyle]);

  /** Past throws stay pinned to the map as little dart holes. */
  const steckLöcher = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    for (const m of markerRef.current) m.remove();
    markerRef.current = wuerfRef.current.map(eintrag => {
      const el = document.createElement('div');
      el.className = 'pfyl-loch';
      el.setAttribute('aria-hidden', 'true');
      el.title = eintrag.ziuName ?? '';
      return new ctx.Marker({ element: el })
        .setLngLat([eintrag.wurf.lon, eintrag.wurf.lat])
        .addTo(ctx.map);
    });
  }, []);

  // One map instance for the component's lifetime; the view mode only swaps
  // the style and projection, which keeps the dart holes and camera alive.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Set first in the cleanup, so a build still waiting on the library
    // stands down rather than opening a map nothing will remove.
    let disposed = false;

    const build = async () => {
      const maplibre = await loadMaplibre();
      if (disposed) return null;

      ctxRef.current = openMap(maplibre, container, aasichtRef.current, {
        onStyleLoad: syncStyle,
        onEngage: engage,
        onLoad: () => onZwaegRef.current?.(),
      });
      richtUus();
      steckLöcher();
      return ctxRef.current.map;
    };
    bauRef.current = build().catch((error: unknown) => {
      console.error(error);
      return null;
    });

    return () => {
      disposed = true;
      stopRotation();
      for (const m of markerRef.current) m.remove();
      markerRef.current = [];
      ctxRef.current?.map.remove();
      ctxRef.current = null;
    };
  }, [engage, richtUus, steckLöcher, stopRotation, syncStyle]);

  useEffect(() => {
    aasichtRef.current = aasicht;
    richtUus();
  }, [aasicht, richtUus]);

  useEffect(() => {
    wuerfRef.current = wuerf;
    steckLöcher();
  }, [wuerf, steckLöcher]);

  // Sized explicitly rather than with `absolute inset-0`: maplibre's own
  // stylesheet forces `position: relative` on .maplibregl-map, which would
  // override the utility class and collapse the container to zero height.
  //
  // That same forced `position` is what makes --z-charte bite: it pins the map
  // to the base layer of the scale and, being a stacking context, boxes
  // maplibre's own control z-indexes in here rather than letting them compete
  // with the app chrome outside.
  return (
    <Fragment>
      <div ref={containerRef} className="z-(--z-charte) size-full" />
      <Quelle aasicht={aasicht} />
    </Fragment>
  );
}

/**
 * The map credits, bottom right where MapLibre's control used to sit. While
 * the settings panel is open it covers that corner, so the credits move left
 * by the panel width (WoHaere's w-[min(20rem,100vw)]) to stay visible.
 */
function Quelle({ aasicht }: { aasicht: Aasicht }) {
  return (
    <p
      className="absolute right-0 bottom-0 z-(--z-charte) bg-white/50 px-1.5 text-[10px] leading-5 text-black/75 in-data-panee-offe:mr-[min(20rem,100vw)]"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      {creditsFor(aasicht).map((credit, i) => (
        <Fragment key={credit.label}>
          {i > 0 && ' | '}
          {credit.href ? (
            <a
              href={credit.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {credit.label}
            </a>
          ) : (
            credit.label
          )}
        </Fragment>
      ))}
    </p>
  );
}
