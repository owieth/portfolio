import { afterEach, describe, expect, it, vi } from 'vitest';

import { fragWurf } from '@/lib/wo-haere/fragWurf';
import { WURF_ENDPOINT } from '@/lib/wo-haere/routes';

const ORT = { lat: 46.948, lon: 7.4474 };

const antwortet = (respond: () => Promise<Response>) => {
  const fetch =
    vi.fn<(url: string, init: RequestInit) => Promise<Response>>(respond);
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fragWurf', () => {
  it('sends the spot once and hands on the place', async () => {
    const wurf = { art: 'dernaebe', grund: 'usland', ...ORT };
    const fetch = antwortet(async () => Response.json(wurf));

    expect(await fragWurf(ORT)).toEqual({ wurf });

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(WURF_ENDPOINT);
    expect(JSON.parse(String(init.body))).toEqual(ORT);
  });

  it('answers a refused request with its status', async () => {
    antwortet(async () => Response.json({}, { status: 502 }));

    expect(await fragWurf(ORT)).toEqual({ wurf: null, status: 502 });
  });

  // It is asked before anything waits for the answer, so a rejection would
  // surface as an unhandled one while the dart is still flying.
  it.each([
    ['the network is down', async () => Promise.reject(new TypeError('x'))],
    ['the answer is not JSON', async () => new Response('<html>')],
  ])('does not reject when %s', async (_name, respond) => {
    antwortet(respond);

    expect(await fragWurf(ORT)).toEqual({ wurf: null, status: null });
  });
});
