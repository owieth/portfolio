import Image from 'next/image';

import { cityPhoto } from '@/lib/stats/flights/city-photos';
import { cn } from '@/lib/wo-haere/cn';

/**
 * A city's photo as a polaroid, pinned above its airport on the globe.
 *
 * The cards sit over every tap target, so a tap lands on the card it looks
 * like it lands on and not on a dot hidden under it. The last airport picked,
 * by its card or its dot, is pulled to the top of the pile and stays there
 * until another one is; the others selected with it sit just below.
 *
 * Positioned off the same cobe anchor as the airport's tap target, and hidden
 * the same way: `scale` falls back to 0 while the airport is round the back,
 * which also keeps a hidden card from catching taps through the sphere.
 *
 * It fades in as its airport comes round the front, and on first load once
 * cobe has placed the anchors. Opacity reads the same visibility variable as
 * `scale`, but only opacity transitions: on the way back out `scale` drops to
 * 0 at once, so the card leaves with its airport instead of hanging in the air
 * over the back of the globe.
 *
 * Not in the tab order and hidden from assistive tech, because the airport's
 * own target already carries the name and the selection. The card is a second,
 * bigger place to tap, not a second thing to announce.
 */

/** A few degrees either way, fixed per airport so a card never jitters. */
const tilt = (iata: string) =>
  ([...iata].reduce((sum, char, i) => sum + char.charCodeAt(0) * (i + 3), 0) %
    11) -
  5;

const CityPolaroid = ({
  iata,
  city,
  selected,
  raised,
  dimmed,
  onClick,
}: {
  iata: string;
  city: string;
  selected: boolean;
  raised: boolean;
  dimmed: boolean;
  onClick: () => void;
}) => {
  const photo = cityPhoto(iata);

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      className={cn(
        'border-foreground/10 bg-background absolute w-16 -translate-x-1/2 -translate-y-1.5 cursor-pointer rounded-sm border p-1 shadow-md transition-opacity duration-200 ease-out motion-reduce:transition-none sm:w-20',
        raised ? 'z-40' : selected ? 'z-30' : 'z-20',
        // See-through rather than only faded, so the selected routes show
        // where they run under the cards left out.
        dimmed && 'bg-background/35 border-foreground/5 shadow-none',
      )}
      style={{
        positionAnchor: `--cobe-${iata}`,
        left: 'anchor(center)',
        bottom: 'anchor(top)',
        rotate: `${tilt(iata)}deg`,
        scale: `var(--cobe-visible-${iata}, 0)`,
        opacity: `var(--cobe-visible-${iata}, 0)`,
      }}
      onClick={onClick}
    >
      <span className={cn('block', dimmed && 'opacity-35')}>
        {photo && (
          <Image
            src={photo.src}
            alt=""
            width={192}
            height={192}
            unoptimized
            draggable={false}
            className="aspect-square w-full rounded-xs object-cover"
          />
        )}
        <span className="block truncate pt-1 text-center text-xs">{city}</span>
      </span>
    </button>
  );
};

export default CityPolaroid;
