import type { AirportCode } from '@/lib/stats/flights/airports';

/**
 * One photo per city the flight log has landed in, pinned to the globe as a
 * polaroid over its airport.
 *
 * All from Wikimedia Commons, every one rated a Quality Image there, and all
 * under licences that allow reuse with credit: CC BY, CC BY-SA or the Free Art
 * License. Each is cropped to a square and scaled down to 192px, which is the
 * change the share-alike licences ask to be stated; the credits under the
 * globe say so.
 *
 * Keyed on the airport rather than the city, because the airport is what the
 * globe has. An airport without an entry still gets a polaroid, with its city
 * name and no photo.
 */

export interface CityPhoto {
  /** Served from `public/`, square, 192px. */
  src: string;
  creator: string;
  license: string;
  licenseUrl: string;
  /** The file's page on Wikimedia Commons. */
  sourceUrl: string;
}

export const CITY_PHOTOS: Partial<Record<AirportCode, CityPhoto>> = {
  ZRH: {
    src: '/flights/cities/zrh.webp',
    creator: 'Jakub Hałun',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Grossm%C3%BCnster_and_Limmat_River,_Zurich,_20250330_1239_7931.jpg',
  },
  GVA: {
    src: '/flights/cities/gva.webp',
    creator: 'Terragio67',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Arc-en-ciel_sur_le_jet_d%27eau_de_Gen%C3%A8ve_-_GT_2025.jpg',
  },
  BSL: {
    src: '/flights/cities/bsl.webp',
    creator: 'Michielverbeek',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Basel,_Kleinbasel_vanaf_Les_Trois_Rois_IMG_1649_2022-05-15_15.27.jpg',
  },
  LHR: {
    src: '/flights/cities/lhr.webp',
    creator: 'Mike Peel, www.mikepeel.net',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:At_London_2025_569_-_Westminster_Bridge_with_Palace_of_Westminster.jpg',
  },
  OSL: {
    src: '/flights/cities/osl.webp',
    creator: 'Christian David',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Oslo_Opera_House_(Den_Norske_Opera_%26_Ballett),_Norway.jpg',
  },
  BOS: {
    src: '/flights/cities/bos.webp',
    creator: 'King of Hearts',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Boston_skyline_from_Longfellow_Bridge_September_2017_panorama_2.jpg',
  },
  JFK: {
    src: '/flights/cities/jfk.webp',
    creator: 'King of Hearts',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Jersey_City_November_2014_panorama_2.jpg',
  },
  VIE: {
    src: '/flights/cities/vie.webp',
    creator: 'Mike Peel, www.mikepeel.net',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:At_Vienna_2025_026_-_Wiener_Riesenrad.jpg',
  },
  RHO: {
    src: '/flights/cities/rho.webp',
    creator: 'Ввласенко',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Pier_at_Lindos._Rhodes,_Greece.jpg',
  },
  AMS: {
    src: '/flights/cities/ams.webp',
    creator: 'Basile Morin',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Colorful_canal_houses_at_golden_hour_in_Damrak_avenue_Amsterdam_the_Netherlands.jpg',
  },
  LIS: {
    src: '/flights/cities/lis.webp',
    creator: 'Jakub Hałun',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Tram_of_line_28E_on_Rua_Augusto_Rosa_in_Lisbon,_20250603_2011_9033.jpg',
  },
  BER: {
    src: '/flights/cities/ber.webp',
    creator: 'Anastasiya Lvova',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Rotes_Rathaus_und_Berliner_Fernsehturm.jpg',
  },
  ARN: {
    src: '/flights/cities/arn.webp',
    creator: 'Julian Herzog',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Skeppsbrokajen_Gamla_Stan_from_Skeppsholmen_Stockholm_2016_01.jpg',
  },
  CPH: {
    src: '/flights/cities/cph.webp',
    creator: 'Jakub Hałun',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Nyhavn,_Copenhagen,_20220618_1725_7350.jpg',
  },
  BCN: {
    src: '/flights/cities/bcn.webp',
    creator: 'kallerna',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Sagrada_Familia_Barcelona_2.jpg',
  },
  KRK: {
    src: '/flights/cities/krk.webp',
    creator: 'Igor123121',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Czerwie%C5%84ski_Boulevard,_view_from_W,_Krak%C3%B3w,_Poland.jpg',
  },
};

export const cityPhoto = (iata: string): CityPhoto | null =>
  CITY_PHOTOS[iata as AirportCode] ?? null;
