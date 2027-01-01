import type { LatLon } from '@/lib/wo-haere/geo/ch';
import type { Wurf } from '@/lib/wo-haere/geo/resolveHit';
import { WURF_ENDPOINT } from '@/lib/wo-haere/routes';

/** `status` is null when no usable response came back. */
export type Antwort = { wurf: Wurf } | { wurf: null; status: number | null };

/** Asks what is at the spot a dart was thrown to. */
export async function fragWurf(ort: LatLon): Promise<Antwort> {
  try {
    const res = await fetch(WURF_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ort),
    });
    if (!res.ok) return { wurf: null, status: res.status };
    return { wurf: (await res.json()) as Wurf };
  } catch {
    return { wurf: null, status: null };
  }
}
