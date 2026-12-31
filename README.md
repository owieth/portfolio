# olivierwinkler.ch

The source of [olivierwinkler.ch](https://olivierwinkler.ch): the home page, the
`/projects` case studies (`inputmetrics`, `macvitals`, `wo-haere`), `/stats`,
which covers the flights taken and the Swiss rail lines ridden and reads them
from Supabase, and the `/design` and `/privacy` pages. The wo häre? game runs at
`/projects/wo-haere/play`, with its API routes under `src/app/api/wo-haere/`
(`og`, `wurf`). The Swiss rail data pipeline behind `/stats` lives in `rail/`.

The site deploys on Vercel.

## Requirements

- **pnpm**, and only pnpm. The security pins in `pnpm.overrides` in
  `package.json` and the seven-day release quarantine in `pnpm-workspace.yaml`
  are pnpm settings; npm and yarn ignore both.
- **Node 22.18 or later.** CI runs Node 22. The rail CLI and the `scripts/*.mjs`
  run `.ts` files directly through Node's type stripping, which is on by default
  from 22.18.
- **The Supabase CLI**, installed separately. It is not a package dependency.

## Setup

```sh
pnpm install
cp .env.example .env.local
```

[`.env.example`](.env.example) lists every key the repo reads. Each one can stay
unset for local work:

| Key                        | What it does                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_GTM_ID`       | Loads the Tag Manager container. Unset, the analytics layer is a no-op that logs to the console. |
| `NEXT_PUBLIC_GA_ID`        | The GA4 property. GA4 is configured inside the Tag Manager container.                            |
| `GA4_API_SECRET`           | Server-only, for the GA4 Measurement Protocol.                                                   |
| `SUPABASE_URL`             | Server-only. Unset, the Supabase layer is a no-op and the client is never constructed.           |
| `SUPABASE_PUBLISHABLE_KEY` | Server-only, with `SUPABASE_URL`.                                                                |
| `DATABASE_URL`             | Only for `pnpm reconcile:data`. It is the database password; never set it on Vercel.             |
| `TRIPS_CALENDAR_URL`       | Only for `pnpm trips:data`. The Trips calendar's link; never commit it.                          |
| `TRIPS_DATABASE_URL`       | Only for `pnpm trips:data --apply`. The `trips_writer` role's connection string.                 |
| `SUPABASE_ACCESS_TOKEN`    | Only for `pnpm supabase`. A token of the account that owns the project; never set it on Vercel.  |

## Local data

[`supabase/config.toml`](supabase/config.toml) runs a local Postgres 17 on port
54322 and the API on port 54321.

```sh
supabase start
supabase status
```

Put the API URL and the publishable key that `supabase status` prints into
`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Then
`supabase db reset` re-applies the migrations and loads the seeds,
`seeds/rail.sql`, `seeds/rail_rides.sql` and `seeds/rail_rides_logged.sql`.

Production migrations and seeds are pushed by hand, with
`pnpm supabase db push --include-seed`. No CI job pushes them. The wrapper links
the project on first use and runs as the account of `SUPABASE_ACCESS_TOKEN`, so
the push cannot land in a project of another account the CLI is logged in to.

## Deploy

The wo häre? API routes, `/api/wo-haere/wurf` and `/api/wo-haere/og`, take
anonymous requests and call swisstopo on every cache miss. The app has no rate
limiter of its own; it relies on the Vercel Firewall rule "Rate Limit Wurf API",
which limits `/api/wo-haere/wurf` and `/api/wo-haere/og` to 25 requests per 60
seconds per IP (fixed window). A throw takes a few seconds to fly and read, so
real play stays well below that. Keep the rule active.

## Commands

| Command                  | What it does                                                               |
| ------------------------ | -------------------------------------------------------------------------- |
| `pnpm dev`               | Runs the dev server on http://localhost:3000.                              |
| `pnpm build`             | Builds the site for production.                                            |
| `pnpm start`             | Serves the production build.                                               |
| `pnpm test`              | Runs the tests once.                                                       |
| `pnpm test:watch`        | Runs the tests in watch mode.                                              |
| `pnpm lint`              | Runs ESLint.                                                               |
| `pnpm supabase`          | Runs the Supabase CLI against the hosted project, as its owner's account.  |
| `pnpm react-doctor`      | Runs React Doctor over the components.                                     |
| `pnpm og:world`          | Regenerates the land silhouette the passport share card is drawn on.       |
| `pnpm og:flags`          | Regenerates the flags inlined into the passport share card.                |
| `pnpm vocab:wo-haere`    | Checks the game's Berndeutsch words against the berndeutsch.ch dictionary. |
| `pnpm coords:wo-haere`   | Verifies every curated destination against swisstopo.                      |
| `pnpm simulate:wo-haere` | Reproduces the throw calibration table.                                    |

The seven `*:data` scripts (`build`, `diff`, `recon`, `seed`, `rides`,
`reconcile` and `trips`) run the rail pipeline; [`rail/README.md`](rail/README.md) documents
each one.

To check formatting, run `pnpm exec prettier --check <paths>`. Do not run
`pnpm prettier`: it is `prettier --write .` and rewrites the whole repo.

## Tests

`pnpm test` runs Vitest over `src/**/*.test.ts` and `rail/src/**/*.test.ts`.

The rail tests that need a database are opt-in locally. After
`supabase db reset`, point `RAIL_TEST_DATABASE_URL` at the local Supabase, and
they run in transactions that are rolled back:

```sh
RAIL_TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres pnpm test
```

That URL is the Supabase CLI's public local default, not a secret. In CI, the
`Database` workflow runs these tests on changes to the schema, the seeds or the
reconcile.

## Other docs

- [`rail/README.md`](rail/README.md): the Swiss rail data pipeline.
- [`gtm/README.md`](gtm/README.md): the Tag Manager container.

## Inspiration

https://linusrogge.com/

https://antonstallboerger.com/

https://sdrn.co/

https://id-c.se/

https://chris-wang.com/

https://www.haydenbleasel.com/
