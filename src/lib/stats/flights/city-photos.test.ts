import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CITY_PHOTOS, cityPhoto } from '@/lib/stats/flights/city-photos';

describe('CITY_PHOTOS', () => {
  it('points every entry at a file that ships in public/', () => {
    for (const photo of Object.values(CITY_PHOTOS)) {
      expect(existsSync(join(process.cwd(), 'public', photo.src))).toBe(true);
    }
  });

  it('only credits licences that allow reuse', () => {
    for (const { license, licenseUrl } of Object.values(CITY_PHOTOS)) {
      expect(license).toMatch(/^(CC BY(-SA)? [\d.]+|Free Art License 1\.3)$/);
      expect(licenseUrl).toMatch(/^https:\/\//);
    }
  });

  it('answers null for a code it has no photo for', () => {
    expect(cityPhoto('XXX')).toBeNull();
  });
});
