import { expect, it } from 'vitest';

import { hashRows, plural, sample } from './log.ts';

it('counts in words, with a plural of its own where English needs one', () => {
  expect(plural(1, 'line')).toBe('1 line');
  expect(plural(5515, 'line')).toBe('5,515 lines');
  expect(plural(2, 'entry', 'entries')).toBe('2 entries');
});

it('says that a list goes on only when it does', () => {
  expect(sample(['a', 'b', 'c', 'd', 'e'])).toBe('a, b, c, d, e');
  expect(sample(['a', 'b', 'c', 'd', 'e', 'f'])).toBe('a, b, c, d, e, …');
});

it('gives other rows another hash, also when their text joins to the same', () => {
  expect(hashRows(['ab', 'c'])).toBe(hashRows(['ab', 'c']));
  expect(hashRows(['ab', 'c'])).not.toBe(hashRows(['a', 'bc']));
});
