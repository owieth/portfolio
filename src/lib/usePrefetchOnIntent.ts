'use client';

import { useState, type FocusEvent, type PointerEvent } from 'react';

/** Pages too heavy to download for everyone who merely sees a link to them. */
const HEAVY_PAGES = new Set(['/stats']);

/**
 * Props for a `Link` to one of the pages above. Next preloads a page as soon as
 * a link to it is visible, and the header and footer link to every page from
 * every page. With these, a heavy page waits until the mouse or the keyboard
 * reaches its link, which is still ahead of the click. Every other link keeps
 * the default.
 *
 * A finger does not count. The click follows a touch too soon for the preload
 * to finish, and Next then downloads the page a second time.
 */
export function usePrefetchOnIntent(href: string) {
  const [intent, setIntent] = useState(false);

  if (!HEAVY_PAGES.has(href)) return {};

  return {
    prefetch: intent ? null : false,
    onPointerEnter: ({ pointerType }: PointerEvent) => {
      if (pointerType !== 'touch') setIntent(true);
    },
    onFocus: ({ currentTarget }: FocusEvent) => {
      if (currentTarget.matches(':focus-visible')) setIntent(true);
    },
  };
}
