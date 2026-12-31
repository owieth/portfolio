/**
 * The text of an iCalendar feed, down to one property of one event. What a
 * trip is made of is for `trips/events.ts` to say.
 */

export interface Property {
  params: string;
  value: string;
}

/**
 * Undo RFC 5545 line folding, where a line break followed by one space or tab
 * continues the line before it. Long `LOCATION` values fold mid-word, so
 * parsing without this cuts a station name in half.
 */
function unfold(text: string): string {
  return text.replaceAll(/\r?\n[ \t]/g, '');
}

/** `\n`, `\,` and `\;` are escapes in a property value; a literal backslash is `\\`. */
export function unescape(value: string): string {
  return value.replaceAll(/\\([\\,;nN])/g, (_, char: string) =>
    char === 'n' || char === 'N' ? '\n' : char,
  );
}

/**
 * One property of one event. Matches the name up to the `;` or `:` that ends
 * it, so `DTSTART;TZID=Europe/Zurich` and a bare `DTSTART` both answer to
 * `DTSTART`.
 */
export function property(event: string, name: string): Property | undefined {
  const match = new RegExp(`^${name}(;[^:\\n]*)?:(.*)$`, 'm').exec(event);

  return match ? { params: match[1] ?? '', value: match[2] } : undefined;
}

/** The text of each `VEVENT`, unfolded. */
export function eventBlocks(text: string): string[] {
  return unfold(text)
    .split('BEGIN:VEVENT')
    .slice(1)
    .map(block => block.slice(0, block.indexOf('END:VEVENT')));
}
