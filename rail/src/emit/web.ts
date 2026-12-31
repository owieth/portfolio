/**
 * The copy of `lines.geojson` the map downloads, as pure functions from the full
 * collection to a slim one.
 *
 * The full file is for review and diffing and is far too heavy for a phone. The
 * web copy keeps the same features under the same ids, simplified to what a
 * Swiss-wide map can show and rounded like the full file. Its properties are cut
 * to `id`, which joins to `rail_lines`, and `category`, which the map styles by;
 * everything else is read from Postgres by `id`.
 *
 * The OSM attribution is carried over untouched, because the ODbL asks for it
 * on anything built from the geometry, and a simplified shape is still that.
 */

import type { Feature, FeatureCollection, MultiLineString } from 'geojson';

import type { Category } from '../allowlist/categories.ts';
import type { Geometry } from '../match.ts';
import { compare } from '../merge/key.ts';
import type { Attribution } from '../overpass/attribution.ts';
import { roundParts } from './geojson.ts';
import type { FeatureProperties, LineCollection } from './geojson.ts';
import { simplifyPart } from './simplify.ts';

export type WebProperties = {
  id: string;
  category: Category;
};

export type WebFeature = Feature<MultiLineString, WebProperties>;

export type WebCollection = LineCollection<WebProperties>;

/** `lines.geojson` as read back, its coordinates the `[lon, lat]` pairs it was written with. */
export type SourceCollection = FeatureCollection<
  Geometry,
  FeatureProperties
> & {
  attribution: Attribution;
};

export type SourceFeature = SourceCollection['features'][number];

export function toWebFeature(
  feature: SourceFeature,
  toleranceM: number,
): WebFeature {
  const coordinates = roundParts(
    feature.geometry.coordinates.map(part => simplifyPart(part, toleranceM)),
  );

  return {
    type: 'Feature',
    properties: {
      id: feature.properties.id,
      category: feature.properties.category,
    },
    geometry: { type: 'MultiLineString', coordinates },
  };
}

export function toWebCollection(
  source: SourceCollection,
  toleranceM: number,
): WebCollection {
  return {
    type: 'FeatureCollection',
    attribution: source.attribution,
    features: source.features
      .map(feature => toWebFeature(feature, toleranceM))
      .sort((a, b) => compare(a.properties.id, b.properties.id)),
  };
}

/**
 * Simplifying can leave nothing of a tiny loop, and a line without a part would
 * never show on the map.
 */
export function assertWebCollection(web: WebCollection): void {
  const empty = web.features.find(
    feature => feature.geometry.coordinates.length === 0,
  );

  if (empty !== undefined) {
    throw new Error(
      `${empty.properties.id} has no part left after simplifying, so nothing was written`,
    );
  }
}
