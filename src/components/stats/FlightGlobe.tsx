'use client';

import createGlobe, { type Arc, type Globe, type Marker } from 'cobe';
import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import CityPhotoCredits from '@/components/stats/CityPhotoCredits';
import CityPolaroid from '@/components/stats/CityPolaroid';
import { formatDistanceKm } from '@/lib/stats/flights/format';
import type { GeoPoint } from '@/lib/stats/flights/geo';
import { airportVisits, rankRoutes } from '@/lib/stats/flights/stats';
import { AIRPORT_VISIT_TIERS, tierValue } from '@/lib/stats/flights/tiers';
import type { FlightLeg } from '@/lib/stats/flights/types';
import { prefersReducedMotion } from '@/lib/wo-haere/motion';

/**
 * The flight paths on a cobe globe: one arc per route, one dot per airport,
 * the whole thing turning slowly. It holds still while it is dragged or
 * something on it is picked, and picks the turn back up shortly after. Tapping
 * a route or an airport dims everything it does not touch and names it
 * below.
 *
 * cobe draws dots and arcs into one canvas and offers no hit testing, so the
 * targets are real buttons laid over it with CSS anchor positioning: every
 * marker and arc with an `id` gets an anchor that follows it around the
 * sphere. That also makes the globe reachable from the keyboard, which the
 * MapLibre version never was.
 *
 * `prefersReducedMotion` is imported across the wo häre? boundary rather than
 * moved — promoting it into a shared `src/lib/` is its own change.
 */

type Rgb = [number, number, number];

/** The green already on the home page. One accent, no second colour. */
const ACCENT: Rgb = [0x71 / 255, 0xbc / 255, 0x92 / 255];

/** How much of the accent the unselected half keeps. */
const DIMMED = 0.25;

/**
 * `AIRPORT_VISIT_TIERS` is in pixels; cobe sizes markers as a fraction of the
 * globe's radius. This lands the 2.5px tier on a dot of about that size on a
 * phone-width globe.
 */
const MARKER_SIZE_PER_PX = 0.008;

/** How much a selected dot grows, matching the arcs' 1.8x of old. */
const SELECTED_MARKER_SCALE = 1.5;

/**
 * cobe bends every arc through one control point at a fixed height, whatever
 * its length. Lower than this and the transatlantic arcs sink into the
 * sphere; higher and the Zurich–Geneva hop becomes a spike.
 */
const ARC_HEIGHT = 0.25;

/** Radians of longitude per second, off the frame delta rather than per frame. */
const SPIN_RAD_PER_SEC = 0.05;

/** How long the spin waits after the last drag, selection or focus. */
const RESUME_DELAY_MS = 2000;

/** Radians per dragged pixel. */
const DRAG_SENSITIVITY = 0.005;

/** Below this many pixels of travel a press is a tap, not a drag. */
const DRAG_THRESHOLD = 4;

/** Tilted towards the north, where every airport on the log is. */
const THETA = 0.6;

/** The Atlantic, where most of the arcs are, front and centre. */
const INITIAL_LON = -20;

/** How long a still globe keeps redrawing after it is built; see `settle`. */
const SETTLE_MS = 500;

/** Build the globe slightly before it scrolls into view, not as it lands. */
const PREBUILD_MARGIN = '200px';

interface Palette {
  dark: number;
  baseColor: Rgb;
  glowColor: Rgb;
  mapBrightness: number;
  diffuse: number;
}

/** Read off `--background` in globals.css, so the globe sits on the page. */
const PALETTES: Record<'light' | 'dark', Palette> = {
  light: {
    dark: 0,
    baseColor: [1, 1, 1],
    glowColor: [0.9, 0.9, 0.9],
    mapBrightness: 6,
    diffuse: 1.2,
  },
  dark: {
    dark: 1,
    baseColor: [0.3, 0.3, 0.3],
    glowColor: [0.15, 0.15, 0.15],
    mapBrightness: 6,
    diffuse: 1.2,
  },
};

interface Route {
  key: string;
  from: GeoPoint & { iata: string; city: string };
  to: GeoPoint & { iata: string; city: string };
  flights: number;
  distanceKm: number;
}

interface Airport extends GeoPoint {
  iata: string;
  city: string;
  visits: number;
}

/** What the reader last tapped, and enough of it to both paint and name. */
type Selection =
  | { kind: 'route'; key: string; iatas: [string, string]; label: string }
  | { kind: 'airport'; iata: string; label: string };

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/**
 * The `phi` that turns a longitude to face the camera. cobe places a location
 * at `lon - π` and rotates by `phi` about the pole, so the front is where the
 * two add up to a quarter turn.
 */
const phiFacing = (lon: number) => (3 * Math.PI) / 2 - toRad(lon);

/** The point halfway along the great circle, for turning a route into view. */
function midpoint(a: GeoPoint, b: GeoPoint): GeoPoint {
  const vector = ({ lat, lon }: GeoPoint) => [
    Math.cos(toRad(lat)) * Math.cos(toRad(lon)),
    Math.cos(toRad(lat)) * Math.sin(toRad(lon)),
    Math.sin(toRad(lat)),
  ];
  const [x, y, z] = vector(a).map((value, i) => value + vector(b)[i]);

  return {
    lat: toDeg(Math.atan2(z, Math.hypot(x, y))),
    lon: toDeg(Math.atan2(y, x)),
  };
}

const mix = (from: Rgb, to: Rgb, amount: number): Rgb =>
  from.map((value, i) => value + (to[i] - value) * amount) as Rgb;

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? '' : 's'}`;

const routeSelection = (route: Route): Selection => ({
  kind: 'route',
  key: route.key,
  iatas: [route.from.iata, route.to.iata],
  label: `${route.from.city} · ${route.to.city} — ${plural(route.flights, 'flight')}, ${formatDistanceKm(route.distanceKm)}`,
});

const airportSelection = (airport: Airport): Selection => ({
  kind: 'airport',
  iata: airport.iata,
  label: `${airport.city} (${airport.iata}) — ${plural(airport.visits, 'visit')}`,
});

/** Tapping the same thing twice clears it, so there is always a way back out. */
const toggle = (
  current: Selection | null,
  next: Selection,
): Selection | null =>
  current &&
  current.kind === next.kind &&
  (current.kind === 'route'
    ? current.key === (next as { key: string }).key
    : current.iata === (next as { iata: string }).iata)
    ? null
    : next;

const routeIsSelected = (selection: Selection, route: Route) =>
  selection.kind === 'route'
    ? selection.key === route.key
    : selection.iata === route.from.iata || selection.iata === route.to.iata;

const airportIsSelected = (selection: Selection, iata: string) =>
  selection.kind === 'airport'
    ? selection.iata === iata
    : selection.iatas.includes(iata);

/**
 * The markers and arcs for one selection. The selected ones keep the accent
 * and the rest fade towards the globe's own colour, since cobe has no
 * per-arc opacity to lower instead.
 */
function paint(
  routes: Route[],
  airports: Airport[],
  selection: Selection | null,
  palette: Palette,
): { arcs: Arc[]; markers: Marker[] } {
  const dimmed = mix(palette.baseColor, ACCENT, DIMMED);

  return {
    arcs: routes.map(route => ({
      id: route.key,
      from: [route.from.lat, route.from.lon],
      to: [route.to.lat, route.to.lon],
      color: !selection || routeIsSelected(selection, route) ? ACCENT : dimmed,
    })),
    markers: airports.map(airport => {
      const selected = selection && airportIsSelected(selection, airport.iata);
      const size =
        tierValue(AIRPORT_VISIT_TIERS, airport.visits) * MARKER_SIZE_PER_PX;

      return {
        id: airport.iata,
        location: [airport.lat, airport.lon],
        size: selected ? size * SELECTED_MARKER_SCALE : size,
        color: !selection || selected ? ACCENT : dimmed,
      };
    }),
  };
}

/**
 * Pins a button to one of cobe's anchors. cobe sets the visibility variable
 * to a non-number while the anchor faces the camera, which `scale` rejects
 * and falls back to its initial `none`; behind the globe it is unset and the
 * fallback of 0 collapses the button so it cannot be tapped through the
 * sphere.
 */
const anchoredTo = (name: string): CSSProperties => ({
  positionAnchor: `--cobe-${name}`,
  left: 'anchor(center)',
  top: 'anchor(center)',
  scale: `var(--cobe-visible-${name}, 0)`,
});

const schemeOf = (dark: boolean) => PALETTES[dark ? 'dark' : 'light'];

/**
 * The context cobe opened on this canvas, if it managed to. A canvas hands
 * back the context it already has and null for the other kind, so asking for
 * both never opens a second one.
 */
const contextOf = (canvas: HTMLCanvasElement) =>
  canvas.getContext('webgl2') ?? canvas.getContext('webgl');

const INITIAL_PHI = phiFacing(INITIAL_LON);

/**
 * The airport closest to where a tap landed, which is not always the target
 * it landed on. At this size Zurich, Basel and Geneva sit a few pixels apart
 * and their 24px targets stack, so whichever renders last would otherwise
 * swallow every tap on the other two. Collapsed targets, round the back of
 * the globe, have no size and are skipped.
 */
function nearestAirport(
  event: MouseEvent<HTMLButtonElement>,
  tapped: Airport,
  airportByIata: Map<string, Airport>,
): Airport {
  // A keyboard activation has no position, and means the focused target.
  if (event.detail === 0) return tapped;

  let nearest = tapped;
  let best = Infinity;
  const targets =
    event.currentTarget.parentElement?.querySelectorAll<HTMLElement>(
      '[data-airport]',
    ) ?? [];

  for (const target of targets) {
    const rect = target.getBoundingClientRect();
    if (rect.width === 0) continue;
    const distance = Math.hypot(
      rect.x + rect.width / 2 - event.clientX,
      rect.y + rect.height / 2 - event.clientY,
    );
    const airport = airportByIata.get(target.dataset.airport ?? '');
    if (airport && distance < best) {
      best = distance;
      nearest = airport;
    }
  }

  return nearest;
}

/**
 * An invisible tap target over one of cobe's anchors. 24px whatever the dot
 * underneath, which is what the WCAG target size works out to.
 */
const Target = ({
  anchor,
  airport,
  label,
  pressed,
  onFocus,
  onClick,
}: {
  anchor: string;
  /** Set on airport targets, so a tap can find the nearest of them. */
  airport?: string;
  label: string;
  pressed: boolean;
  onFocus: (event: FocusEvent<HTMLButtonElement>) => void;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) => (
  <button
    type="button"
    data-airport={airport}
    aria-label={label}
    aria-pressed={pressed}
    className="focus-visible:outline-foreground absolute z-20 size-6 -translate-1/2 cursor-pointer rounded-full outline-offset-2 focus-visible:outline-2"
    style={anchoredTo(anchor)}
    onFocus={onFocus}
    onClick={onClick}
  />
);

interface Drag {
  x: number;
  phi: number;
  moved: boolean;
}

/**
 * Horizontal drag turns the globe. The drag stays readable for one frame after
 * the pointer lifts, so the click that follows can tell it was not a tap.
 */
function useDragToTurn(
  phiRef: RefObject<number>,
  globeRef: RefObject<Globe | null>,
) {
  const dragRef = useRef<Drag | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragRef.current = { x: event.clientX, phi: phiRef.current, moved: false };

    const onMove = (move: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || move.pointerId !== event.pointerId) return;
      const dx = move.clientX - drag.x;
      if (Math.abs(dx) > DRAG_THRESHOLD) drag.moved = true;
      phiRef.current = drag.phi + dx * DRAG_SENSITIVITY;
      globeRef.current?.update({ phi: phiRef.current });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      // Left in place until the click that follows has read it.
      requestAnimationFrame(() => {
        dragRef.current = null;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return { dragRef, onPointerDown };
}

/**
 * Builds the cobe globe into the container once it nears the viewport, then
 * keeps it spinning, sized, themed and painted for the selection. Returns
 * false until cobe has a context, and so anchors for the targets to follow.
 */
function useCobeGlobe({
  containerRef,
  globeRef,
  phiRef,
  dragRef,
  routes,
  airports,
  selection,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  globeRef: RefObject<Globe | null>;
  phiRef: RefObject<number>;
  dragRef: RefObject<Drag | null>;
  routes: Route[];
  airports: Airport[];
  selection: Selection | null;
}) {
  const [built, setBuilt] = useState(false);
  // Read by the effect that builds the globe, which must not rebuild on a tap.
  const selectionRef = useRef<Selection | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let globe: Globe | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let frame: number | null = null;
    let previousFrameTime = 0;
    let visible = false;
    // A reader who has asked for less motion never gets the spin at all.
    const spins = !prefersReducedMotion();
    // When the globe last had a reason to hold still; see `held`.
    let heldAt = -Infinity;

    // Read here and never during render: dark mode is pure `@media`, so there
    // is no class or cookie the server could match.
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    let palette = schemeOf(dark.matches);

    const stopSpin = () => {
      if (frame === null) return;
      cancelAnimationFrame(frame);
      frame = null;
    };

    /**
     * The spin waits while someone is dragging, while something is selected
     * (or the selection would turn out of view), and while a target has
     * keyboard focus (or the focus ring would). Only `:focus-visible`: a tap
     * leaves the tapped button focused, and that alone should not stop it.
     */
    const held = () =>
      dragRef.current !== null ||
      selectionRef.current !== null ||
      Boolean(container.parentElement?.matches(':has(:focus-visible)'));

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = previousFrameTime ? now - previousFrameTime : 0;
      previousFrameTime = now;
      if (!globe) return;
      if (held()) {
        heldAt = now;
        return;
      }
      if (now - heldAt < RESUME_DELAY_MS) return;

      phiRef.current -= (SPIN_RAD_PER_SEC * elapsed) / 1000;
      globe.update({ phi: phiRef.current });
    };

    const startSpin = () => {
      if (!spins || !globe || frame !== null) return;
      // Cleared so the first frame after a pause contributes no jump.
      previousFrameTime = 0;
      frame = requestAnimationFrame(tick);
    };

    /**
     * The canvas is made here rather than rendered: cobe wraps it in a div of
     * its own and appends its anchors there, and none of that should be in a
     * tree React reconciles.
     */
    const build = () => {
      const size = container.clientWidth;
      canvas = document.createElement('canvas');
      canvas.className = 'size-full';
      container.append(canvas);

      globe = createGlobe(canvas, {
        width: size,
        height: size,
        devicePixelRatio: Math.min(window.devicePixelRatio, 2),
        phi: phiRef.current,
        theta: THETA,
        mapSamples: 16000,
        markerColor: ACCENT,
        arcColor: ACCENT,
        arcWidth: 0.5,
        arcHeight: ARC_HEIGHT,
        markerElevation: 0.01,
        ...palette,
        ...paint(routes, airports, selectionRef.current, palette),
      });
      globeRef.current = globe;
      setBuilt(contextOf(canvas) !== null);
      if (!spins) settle();
    };

    /**
     * cobe decodes its land texture asynchronously and only draws on
     * `update`, so a globe that never spins would stay an empty sphere. A
     * few redraws cover the decode of what is a tiny inline PNG.
     */
    const settle = () => {
      const until = performance.now() + SETTLE_MS;
      const redraw = (now: number) => {
        if (!globe) return;
        globe.update({});
        if (now < until) requestAnimationFrame(redraw);
      };
      requestAnimationFrame(redraw);
    };

    const onThemeChange = () => {
      palette = schemeOf(dark.matches);
      globe?.update({
        ...palette,
        ...paint(routes, airports, selectionRef.current, palette),
      });
    };
    dark.addEventListener('change', onThemeChange);

    const resizeObserver = new ResizeObserver(() => {
      const size = container.clientWidth;
      globe?.update({ width: size, height: size });
    });
    resizeObserver.observe(container);

    // Two jobs: never open a WebGL context for a reader who scrolls past, and
    // pause the spin while it is off-screen. Once built it stays built.
    const intersectionObserver = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (!visible) {
            stopSpin();
            continue;
          }
          if (!globe) build();
          startSpin();
        }
      },
      { rootMargin: PREBUILD_MARGIN },
    );
    intersectionObserver.observe(container);

    return () => {
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      dark.removeEventListener('change', onThemeChange);
      stopSpin();
      globe?.destroy();
      // cobe's `destroy` frees its buffers but keeps the context, and a page
      // only gets a handful before the browser starts dropping the oldest.
      if (canvas) {
        contextOf(canvas)?.getExtension('WEBGL_lose_context')?.loseContext();
      }
      container.replaceChildren();
      globeRef.current = null;
      setBuilt(false);
    };
  }, [containerRef, globeRef, phiRef, dragRef, routes, airports]);

  useEffect(() => {
    selectionRef.current = selection;
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    globeRef.current?.update(
      paint(routes, airports, selection, schemeOf(dark)),
    );
  }, [globeRef, selection, routes, airports]);

  return built;
}

/**
 * The polaroids and the tap targets laid over the globe.
 *
 * They only render where anchor positioning does; elsewhere they would all
 * stack in the corner, and the globe is still a globe. Nor do the targets
 * render before cobe has drawn: with no anchors to follow they collapse, and a
 * keyboard would tab through every one of them unseen.
 */
function GlobeTargets({
  routes,
  airports,
  selection,
  built,
  onSelect,
  onTurnTo,
}: {
  routes: Route[];
  airports: Airport[];
  selection: Selection | null;
  built: boolean;
  onSelect: (next: Selection) => void;
  onTurnTo: (point: GeoPoint) => void;
}) {
  /**
   * A keyboard reader tabbing onto a dot round the back would otherwise focus
   * something invisible. Only on `:focus-visible`, so a click — which focuses
   * the button too in most browsers — does not yank the globe round.
   */
  const turnToOnKeyboardFocus =
    (point: GeoPoint) => (event: FocusEvent<HTMLButtonElement>) => {
      if (event.currentTarget.matches(':focus-visible')) onTurnTo(point);
    };

  const airportByIata = useMemo(
    () => new Map(airports.map(airport => [airport.iata, airport])),
    [airports],
  );

  return (
    <div className="hidden supports-[anchor-name:--a]:contents">
      {/*
        Least visited first, so the hubs land on top of the pile Europe
        makes. Under the targets, so every dot stays tappable through the
        cards above it.
      */}
      {[...airports].reverse().map(airport => {
        const selected =
          selection !== null && airportIsSelected(selection, airport.iata);
        return (
          <CityPolaroid
            key={airport.iata}
            iata={airport.iata}
            city={airport.city}
            selected={selected}
            dimmed={selection !== null && !selected}
            onClick={() => onSelect(airportSelection(airport))}
          />
        );
      })}
      {built &&
        routes.map(route => (
          <Target
            key={route.key}
            anchor={`arc-${route.key}`}
            label={`${route.from.city} to ${route.to.city}`}
            pressed={selection?.kind === 'route' && selection.key === route.key}
            onFocus={turnToOnKeyboardFocus(midpoint(route.from, route.to))}
            onClick={() => onSelect(routeSelection(route))}
          />
        ))}
      {/* After the routes, so a dot wins where the two overlap. */}
      {built &&
        airports.map(airport => (
          <Target
            key={airport.iata}
            anchor={airport.iata}
            airport={airport.iata}
            label={`${airport.city} (${airport.iata})`}
            pressed={
              selection?.kind === 'airport' && selection.iata === airport.iata
            }
            onFocus={turnToOnKeyboardFocus(airport)}
            onClick={event =>
              onSelect(
                airportSelection(nearestAirport(event, airport, airportByIata)),
              )
            }
          />
        ))}
    </div>
  );
}

/** The routes and airports the globe draws, in the shapes it draws them in. */
function useGlobeData(legs: FlightLeg[]) {
  const routes = useMemo<Route[]>(
    () =>
      rankRoutes(legs).map(({ key, a, b, flights, distanceKm }) => ({
        key,
        from: a,
        to: b,
        flights,
        distanceKm,
      })),
    [legs],
  );
  const airports = useMemo<Airport[]>(
    () =>
      airportVisits(legs).map(({ airport, visits }) => ({
        iata: airport.iata,
        city: airport.city,
        lat: airport.lat,
        lon: airport.lon,
        visits,
      })),
    [legs],
  );

  return { routes, airports };
}

export default function FlightGlobe({ legs }: { legs: FlightLeg[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<Globe | null>(null);
  const phiRef = useRef(INITIAL_PHI);
  const { dragRef, onPointerDown } = useDragToTurn(phiRef, globeRef);
  const { routes, airports } = useGlobeData(legs);

  const [selection, setSelection] = useState<Selection | null>(null);
  const built = useCobeGlobe({
    containerRef,
    globeRef,
    phiRef,
    dragRef,
    routes,
    airports,
    selection,
  });

  const turnTo = (point: GeoPoint) => {
    phiRef.current = phiFacing(point.lon);
    globeRef.current?.update({ phi: phiRef.current });
  };

  /** A drag that ends over a target is not a tap on it. */
  const select = (next: Selection) => {
    if (dragRef.current?.moved) return;
    setSelection(current => toggle(current, next));
  };

  /**
   * A press that started on the globe, never turned it and lands on no target
   * drops the selection. Keyboard readers clear it on the selected target.
   */
  const clearOnEmptyTap = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.moved) return;
    if ((event.target as Element).closest('button')) return;
    setSelection(null);
  };

  return (
    <div className="mt-8">
      {/*
        `touch-action: pan-y` hands vertical swipes to the page and horizontal
        ones to the globe, so a phone can still scroll past it.

        `isolate` gives the box a stacking context, so nothing cobe or the
        targets draw competes with the fixed header.
      */}
      <div
        className="relative isolate mx-auto aspect-square w-full max-w-xl cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerUp={clearOnEmptyTap}
      >
        <div ref={containerRef} className="size-full" />
        <GlobeTargets
          routes={routes}
          airports={airports}
          selection={selection}
          built={built}
          onSelect={select}
          onTurnTo={turnTo}
        />
      </div>
      {/*
        The caption is the only readout of what is selected, so it is polite
        rather than silent. Both branches are one line, which keeps the tap
        from shifting the sections below.
      */}
      <p
        aria-live="polite"
        className="text-muted mt-3 truncate text-sm tabular-nums"
      >
        {selection?.label ?? 'Tap a route or an airport to follow it.'}
      </p>
      <CityPhotoCredits airports={airports} />
    </div>
  );
}
