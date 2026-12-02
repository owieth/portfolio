'use client';

import { Combobox } from '@base-ui/react/combobox';
import { useEffect, useMemo, useRef, useState } from 'react';
// Types only. The library itself comes from `loadMaplibre`, and one value
// import here would put all of it back in the page's initial JS.
import type {
  Map as MlMap,
  LngLatBoundsLike,
  StyleSpecification,
  TransformStyleFunction,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import type { Feature, FeatureCollection, Point } from 'geojson';

import { CH_BOUNDS } from '@/lib/geo/ch';
import { loadMaplibre } from '@/lib/maplibre/load';
import { flatStyle } from '@/lib/stats/maplibre/styles';
import { RAIL_MAP_BOX } from '@/lib/stats/rail/bounds';
import type { RailMapLine } from '@/lib/stats/rail/map';
import type { RailStretch } from '@/lib/stats/rail/stretch';
import type { RailStation } from '@/lib/stats/rail/types';
import { prefersReducedMotion } from '@/lib/wo-haere/motion';

/**
 * The Swiss rail network on a flat map: every line with geometry in a muted
 * grey, what was ridden in the accent, one dot per station gone through. The
 * same family as `FlightGlobe` — no labels, one accent, and a tap names the
 * line below the map. The same line can be found by name in the combobox under
 * it, which is the way in for anyone without a pointer.
 *
 * The geometry is fetched by MapLibre from `public/rail/lines.geojson` rather
 * than passed as a prop, so a megabyte of coordinates stays out of the page's
 * RSC payload and out of the JS bundle.
 *
 * What was ridden comes two ways. A line ridden end to end is its own feature
 * in that file, picked out by id. A stretch between two stops was cut out of
 * the same file on the server by `rideStretches`, and arrives as a prop: only
 * the track ridden, one feature per stretch ridden, however often.
 */

const LINES_SOURCE_ID = 'rail-lines';
const STATIONS_SOURCE_ID = 'rail-stations';
const STRETCHES_SOURCE_ID = 'rail-stretches';
const LINES_HIT_LAYER_ID = 'rail-lines-hit';
const LINES_LAYER_ID = 'rail-lines';
const RIDDEN_LAYER_ID = 'rail-ridden';
const STRETCHES_LAYER_ID = 'rail-stretched';
const SELECTED_LAYER_ID = 'rail-selected';
const STATIONS_LAYER_ID = 'rail-stations';

const LINES_URL = '/rail/lines.geojson';

/** What `lines.geojson` carries in its own `attribution`; ODbL wants it shown. */
const LINES_ATTRIBUTION = '© OpenStreetMap contributors';

/** Roughly half a fingertip, which is what the WCAG 24px target works out to. */
const HIT_RADIUS = 12;

/** The green already on the home page and the globe. One accent. */
const ACCENT = '#71BC92';

/**
 * What the rest of the network fades to while one line is picked out. Higher
 * than the globe's, since here the grey is the map rather than the backdrop.
 */
const DIMMED = 0.3;

/** The stations' halo: the accent at low opacity rather than a second colour. */
const HALO = 0.25;

/**
 * Darker than the country outline in light mode and lighter than it in dark,
 * so the network reads as the subject and the border as the frame.
 */
const MUTED: Record<Scheme, string> = {
  light: 'hsl(0, 0%, 62%)',
  dark: 'hsl(0, 0%, 36%)',
};

const CH_FIT: [[number, number], [number, number]] = [
  [CH_BOUNDS.west, CH_BOUNDS.south],
  [CH_BOUNDS.east, CH_BOUNDS.north],
];

/**
 * Slack around the country, for the reason Wandcharte gives for `CH_ROOM`:
 * `maxBounds` forces the viewport inside it, and a tight box would stop a
 * portrait phone from ever seeing the whole of Switzerland.
 */
const CH_ROOM: LngLatBoundsLike = [
  [RAIL_MAP_BOX.west, RAIL_MAP_BOX.south],
  [RAIL_MAP_BOX.east, RAIL_MAP_BOX.north],
];

/**
 * Street level, roughly. The basemap is land, water and borders and nothing
 * else, so further in shows no more than this does, and the line widths stop
 * growing at 12.
 */
const MAX_ZOOM = 14;

const PREBUILD_MARGIN = '200px';

type Scheme = 'light' | 'dark';
type MapLayer = StyleSpecification['layers'][number];
type MapSource = StyleSpecification['sources'][string];
type LineLayer = Extract<MapLayer, { type: 'line' }>;
type LineWidth = NonNullable<NonNullable<LineLayer['paint']>['line-width']>;

/**
 * A style expression. MapLibre re-exports neither `ExpressionSpecification`
 * nor `FilterSpecification`, so it is read back off the one place the shipped
 * types spell it out: the predicate slot of a `case`.
 */
type Expression = Extract<
  Extract<LineWidth, readonly ['case', ...unknown[]]>[1],
  object
>;

/** Thin enough at the whole-country zoom that parallel lines stay apart. */
const width = (at7: number, at12: number) =>
  ['interpolate', ['linear'], ['zoom'], 7, at7, 12, at12] as Expression;

/** The empty string matches no feature, so nothing selected draws nothing. */
const selectedFilter = (id: string | null) =>
  ['==', ['get', 'id'], id ?? ''] as Expression;

const opacityFor = (selectedId: string | null) =>
  selectedId === null ? 1 : DIMMED;

function sourcesFor(
  stations: RailStation[],
  stretches: RailStretch[],
): Record<string, MapSource> {
  const dots: Feature<Point>[] = stations.flatMap(({ didok, lat, lon }) =>
    lat === null || lon === null
      ? []
      : [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [lon, lat] },
            properties: { didok },
          },
        ],
  );

  return {
    [LINES_SOURCE_ID]: {
      type: 'geojson',
      data: LINES_URL,
      attribution: LINES_ATTRIBUTION,
    },
    [STATIONS_SOURCE_ID]: {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: dots } as FeatureCollection,
    },
    [STRETCHES_SOURCE_ID]: {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: stretches },
    },
  };
}

/**
 * Per scheme, so a theme swap diffs down to a paint change on the muted
 * layer. The selection goes in too, so the same diff leaves it alone and a
 * line picked before the style loaded is drawn picked.
 */
function layersFor(
  scheme: Scheme,
  wholeIds: string[],
  selectedId: string | null,
): MapLayer[] {
  const opacity = opacityFor(selectedId);

  return [
    {
      id: LINES_HIT_LAYER_ID,
      type: 'line',
      source: LINES_SOURCE_ID,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-opacity': 0, 'line-width': HIT_RADIUS * 2 },
    },
    {
      id: LINES_LAYER_ID,
      type: 'line',
      source: LINES_SOURCE_ID,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': MUTED[scheme],
        'line-opacity': opacity,
        'line-width': width(1, 2.5),
      },
    },
    {
      id: RIDDEN_LAYER_ID,
      type: 'line',
      source: LINES_SOURCE_ID,
      filter: ['in', ['get', 'id'], ['literal', wholeIds]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ACCENT,
        'line-opacity': opacity,
        'line-width': width(2, 4),
      },
    },
    {
      id: STRETCHES_LAYER_ID,
      type: 'line',
      source: STRETCHES_SOURCE_ID,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ACCENT,
        'line-opacity': opacity,
        'line-width': width(2, 4),
      },
    },
    {
      id: SELECTED_LAYER_ID,
      type: 'line',
      source: LINES_SOURCE_ID,
      filter: selectedFilter(selectedId),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ACCENT, 'line-width': width(4, 7) },
    },
    {
      id: STATIONS_LAYER_ID,
      type: 'circle',
      source: STATIONS_SOURCE_ID,
      paint: {
        'circle-color': ACCENT,
        'circle-opacity': opacity,
        'circle-radius': width(2.5, 4),
        'circle-stroke-color': ACCENT,
        'circle-stroke-opacity': HALO * opacity,
        'circle-stroke-width': 3,
      },
    },
  ];
}

/**
 * Picks the selected line out and fades the rest, as the globe does. The same
 * paint `layersFor` declares, so a theme swap and a selection never disagree.
 */
function applySelection(map: MlMap, selectedId: string | null): void {
  if (!map.getLayer(SELECTED_LAYER_ID)) return;

  const opacity = opacityFor(selectedId);

  map.setFilter(SELECTED_LAYER_ID, selectedFilter(selectedId));
  map.setPaintProperty(LINES_LAYER_ID, 'line-opacity', opacity);
  map.setPaintProperty(RIDDEN_LAYER_ID, 'line-opacity', opacity);
  map.setPaintProperty(STRETCHES_LAYER_ID, 'line-opacity', opacity);
  map.setPaintProperty(STATIONS_LAYER_ID, 'circle-opacity', opacity);
  map.setPaintProperty(
    STATIONS_LAYER_ID,
    'circle-stroke-opacity',
    HALO * opacity,
  );
}

export default function RailMap({
  lines,
  stations,
  wholeIds,
  stretches,
}: {
  lines: RailMapLine[];
  stations: RailStation[];
  /** Lines ridden end to end, drawn whole. */
  wholeIds: string[];
  /** The track between two stops, once per stretch ridden. */
  stretches: RailStretch[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const lineById = useMemo(
    () => new Map(lines.map(line => [line.id, line])),
    [lines],
  );
  const riddenIds = useMemo(
    () => lines.filter(({ touched }) => touched).map(({ id }) => id),
    [lines],
  );
  const sources = useMemo(
    () => sourcesFor(stations, stretches),
    [stations, stretches],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Read inside map handlers, which outlive the render that registered them.
  const selectedIdRef = useRef<string | null>(null);
  const selected = selectedId === null ? null : lineById.get(selectedId);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MlMap | null = null;
    // Set first in the cleanup, so a build still waiting on the library
    // stands down rather than opening a map nothing will remove.
    let disposed = false;
    const ridden = new Set(riddenIds);

    // Read here and never during render: dark mode is pure `@media`, so there
    // is no class or cookie the server could match and a branch in JSX would
    // hydrate wrong.
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const scheme = (): Scheme => (dark.matches ? 'dark' : 'light');
    const layers = () => layersFor(scheme(), wholeIds, selectedIdRef.current);

    /**
     * `addSource` and `addLayer` both throw "Style is not done loading" before
     * the style is ready, so they live here rather than beside the constructor
     * — and `isStyleLoaded()` is not a reliable gate, see the docblock on
     * `Wandcharte.syncStyle`.
     *
     * Every call is guarded, because `transformStyle` carries the sources and
     * layers across a theme swap and `style.load` fires again afterwards.
     */
    const onStyleLoad = () => {
      if (!map) return;
      for (const [id, source] of Object.entries(sources)) {
        if (!map.getSource(id)) map.addSource(id, source);
      }
      for (const layer of layers()) {
        if (!map.getLayer(layer.id)) map.addLayer(layer);
      }
    };

    const pointer = (over: boolean) => () => {
      if (map) map.getCanvas().style.cursor = over ? 'pointer' : '';
    };

    const build = async () => {
      const maplibre = await loadMaplibre();
      if (disposed) return;

      map = new maplibre.Map({
        container,
        style: flatStyle(scheme()),
        // Fitted once, on construction, so it never animates into place.
        bounds: CH_FIT,
        fitBoundsOptions: { padding: 16 },
        maxBounds: CH_ROOM,
        maxZoom: MAX_ZOOM,
        renderWorldCopies: false,
        // Scroll zoom stays on but only sees a wheel with a modifier held; see
        // `onWheel`. Not `cooperativeGestures`: it sets `touch-action: pan-x
        // pan-y` and gates `touchmove` on two touches, so a one-finger drag on
        // a phone would scroll the page instead of panning the map.
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // Nothing here moves on its own. MapLibre's inertia and zoom eases are
        // the only motion left, and this turns both into jumps.
        reduceMotion: prefersReducedMotion(),
        attributionControl: { compact: true },
      });
      map.touchZoomRotate.disableRotation();
      map.keyboard.disableRotation();
      // The only zoom a mouse can see. Pinch and double-click need no button.
      map.addControl(new maplibre.NavigationControl({ showCompass: false }));
      mapRef.current = map;

      map.on('style.load', onStyleLoad);

      map.on('click', LINES_HIT_LAYER_ID, event => {
        const features = event.features ?? [];
        // Lines share track, so a tap routinely catches several. One that
        // was ridden is the likelier subject than the grey under it.
        const feature =
          features.find(({ properties }) => ridden.has(properties.id)) ??
          features[0];
        const id = feature?.properties.id;
        if (typeof id !== 'string' || !lineById.has(id)) return;

        setSelectedId(current => (current === id ? null : id));
      });

      map.on('click', event => {
        if (!map) return;
        const hits = map.queryRenderedFeatures(event.point, {
          layers: [LINES_HIT_LAYER_ID],
        });
        if (hits.length === 0) setSelectedId(null);
      });

      map.on('mouseenter', LINES_HIT_LAYER_ID, pointer(true));
      map.on('mouseleave', LINES_HIT_LAYER_ID, pointer(false));
    };

    /**
     * A bare `setStyle` takes the diff path, which removes every source and
     * layer the incoming style does not declare — all of ours.
     * `transformStyle` runs before the diff instead, so nothing is removed and
     * the lines never blink.
     */
    const transformStyle: TransformStyleFunction = (_previous, next) => ({
      ...next,
      sources: { ...next.sources, ...sources },
      layers: [...next.layers, ...layers()],
    });

    /**
     * A plain wheel belongs to the page. Stopped here, on its way down to
     * MapLibre's canvas container, it never zooms the map and still scrolls
     * the page, since nothing cancels it. With ⌘ or Ctrl held, which is also
     * how a trackpad pinch arrives, it goes through and zooms.
     */
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
    };
    container.addEventListener('wheel', onWheel, {
      capture: true,
      passive: true,
    });

    const onThemeChange = () => {
      map?.setStyle(flatStyle(scheme()), { transformStyle });
    };
    dark.addEventListener('change', onThemeChange);

    // No WebGL context and no megabyte of geometry for a reader who scrolls
    // past. Once built the map stays built.
    const observer = new IntersectionObserver(
      entries => {
        if (!map && entries.some(({ isIntersecting }) => isIntersecting)) {
          // No error UI, and no retry: the observer is gone, so the box stays
          // empty until the page is next opened.
          build().catch((error: unknown) => console.error(error));
          observer.disconnect();
        }
      },
      { rootMargin: PREBUILD_MARGIN },
    );
    observer.observe(container);

    return () => {
      disposed = true;
      observer.disconnect();
      container.removeEventListener('wheel', onWheel, { capture: true });
      dark.removeEventListener('change', onThemeChange);
      map?.remove();
      map = null;
      mapRef.current = null;
    };
  }, [sources, riddenIds, wholeIds, lineById]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    const map = mapRef.current;
    if (map) applySelection(map, selectedId);
  }, [selectedId]);

  return (
    <div className="mt-8">
      {/*
        Sized rather than `absolute inset-0`: maplibre's stylesheet forces
        `position: relative` on .maplibregl-map, and both are single-class
        selectors, so `absolute` loses on source order and the box collapses.
        By aspect ratio, since Switzerland is wider than tall and a fixed ratio
        reserves the height before the map exists.

        `isolate` gives the wrapper a stacking context, so nothing maplibre
        draws competes with the fixed header. `border-foreground/20` rather
        than `border-line`, which is half-white in dark mode and would read as
        a highlight around a dark map.

        The variant undoes the safe-area margin in globals.css, which was
        written for the fullscreen wo häre? map and pushes the attribution off
        the edge of an inline box on iOS.
      */}
      <div className="border-foreground/20 relative isolate aspect-4/3 w-full overflow-hidden rounded-lg border sm:aspect-16/10 [&_.maplibregl-ctrl-bottom-right]:mb-0">
        <div ref={containerRef} className="size-full" />
      </div>
      <Combobox.Root<RailMapLine>
        items={lines}
        value={selected ?? null}
        onValueChange={line => setSelectedId(line?.id ?? null)}
        itemToStringLabel={line => line.name}
        isItemEqualToValue={(item, value) => item.id === value.id}
      >
        <div className="border-foreground/20 focus-within:border-foreground/50 mt-3 flex h-10 items-center rounded-lg border">
          <Combobox.Input
            aria-label="Find a line"
            placeholder="Find a line"
            className="placeholder:text-muted h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
          />
          <Combobox.Clear
            aria-label="Clear the line"
            className="text-muted hover:text-foreground flex size-10 shrink-0 items-center justify-center"
          >
            <span aria-hidden>×</span>
          </Combobox.Clear>
        </div>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} className="z-40">
            <Combobox.Popup className="border-foreground/20 bg-background max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-lg border py-1 text-sm shadow-lg">
              <Combobox.Empty className="text-muted px-3 py-2 empty:hidden">
                No line by that name.
              </Combobox.Empty>
              <Combobox.List>
                {(line: RailMapLine) => (
                  <Combobox.Item
                    key={line.id}
                    value={line}
                    className="data-highlighted:bg-foreground/10 flex cursor-default items-center gap-2 px-3 py-2"
                  >
                    <span
                      aria-hidden
                      className="size-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: line.touched ? ACCENT : 'transparent',
                      }}
                    />
                    <span className="truncate">{line.name}</span>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {/*
        The only readout of what is selected, so it is polite rather than
        silent. The name is already in the input above; a screen reader hears
        it here too. One line either way, so a selection never shifts the page.
      */}
      <p
        aria-live="polite"
        className="text-muted mt-2 truncate text-sm tabular-nums"
      >
        {selected ? (
          <>
            <span className="sr-only">{selected.name}: </span>
            {selected.detail}
          </>
        ) : (
          'Tap a line, or find one by name.'
        )}
      </p>
    </div>
  );
}
