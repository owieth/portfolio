import { Fragment } from 'react';

import { cityPhoto } from '@/lib/stats/flights/city-photos';

/**
 * The credits the polaroids' licences ask for: author, licence, a link to the
 * source, and that the photo was changed. Collapsed by default, so it costs
 * the page one line.
 */
const CityPhotoCredits = ({
  airports,
}: {
  airports: { iata: string; city: string }[];
}) => {
  const credited = airports
    .flatMap(airport => {
      const photo = cityPhoto(airport.iata);
      return photo ? [{ ...airport, photo }] : [];
    })
    .sort((a, b) => a.city.localeCompare(b.city));

  if (credited.length === 0) return null;

  return (
    <details className="text-muted mt-2 text-xs">
      <summary className="cursor-pointer">City photos</summary>
      <p className="mt-2 text-pretty">
        From Wikimedia Commons, cropped and scaled down.{' '}
        {credited.map(({ iata, city, photo }, index) => (
          <Fragment key={iata}>
            {index > 0 && ' · '}
            <a href={photo.sourceUrl} className="underline">
              {city}
            </a>{' '}
            by {photo.creator},{' '}
            <a href={photo.licenseUrl} className="underline">
              {photo.license}
            </a>
          </Fragment>
        ))}
      </p>
    </details>
  );
};

export default CityPhotoCredits;
