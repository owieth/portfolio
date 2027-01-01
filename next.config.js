// eslint-disable-next-line @typescript-eslint/no-require-imports -- this file is CommonJS
const { version: maplibreVersion } = require('maplibre-gl/package.json');

/**
 * Report-Only so a wrong allowlist logs violations to the console instead of
 * breaking the site; flipping to the enforcing header is a follow-up. This
 * constrains where resources may load from — it is not an inline-XSS defence:
 * `script-src` keeps `'unsafe-inline'` because GTM injects inline scripts with
 * no nonce and the layout ships an inline JSON-LD script.
 */
const contentSecurityPolicy = [
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://api3.geo.admin.ch https://wmts.geo.admin.ch https://tiles.openfreemap.org",
  "img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com https://*.geo.admin.ch",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    useTypeScriptCli: true,
  },
  // Part of the URL `loadMaplibre` imports from; see scripts/maplibre-worker.mjs.
  env: { MAPLIBRE_VERSION: maplibreVersion },
  // `loadRailGeometry` reads the rail web geometry off the disk, and the ridden
  // track revalidates hourly in a function that would otherwise ship without it.
  // The wo-haere share card reads its Geist TTFs off the disk per request for
  // the same reason, since the bundled `ImageResponse` has no bold weights.
  outputFileTracingIncludes: {
    '/stats/stretches.geojson': ['./public/rail/lines.geojson'],
    '/api/wo-haere/og': [
      './node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf',
      './node_modules/geist/dist/fonts/geist-sans/Geist-Bold.ttf',
      './node_modules/geist/dist/fonts/geist-sans/Geist-Black.ttf',
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy-Report-Only',
            value: contentSecurityPolicy,
          },
        ],
      },
      {
        // Only the current version, so that the answer for a file that is gone
        // can never be kept for a year.
        source: `/maplibre/${maplibreVersion}/:file`,
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
