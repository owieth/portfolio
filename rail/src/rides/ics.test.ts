import { expect, it } from 'vitest';

import { eventBlocks, property, unescape } from './ics.ts';

it('unfolds a value split across lines', () => {
  // A folded line is a break plus one space, and the space is not part of the
  // value: read naively, this station arrives as "Sandacker 19, Möriken A G".
  const [event] = eventBlocks(
    [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'LOCATION:Sandacker 19\\, Möriken A',
      ' G\\, Switzerland',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n'),
  );

  expect(unescape(property(event, 'LOCATION')?.value ?? '')).toBe(
    'Sandacker 19, Möriken AG, Switzerland',
  );
});
