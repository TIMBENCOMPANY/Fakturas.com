# FAKTURAS public invoice tools

Invoicing, reimagined.

The `release/public-tools-only` branch serves an anonymous invoice generator, 12 templates, downloadable PDFs, and VAT and discount calculators. English, French, Spanish, German and Arabic share the same financial calculations. Arabic pages use right-to-left layout. A draft lives in the open page. Download the PDF before leaving or refreshing.

## Run locally

Use Node 24 and pnpm 11.1.3. Run `pnpm install --frozen-lockfile` followed by `pnpm dev`. Open [localhost](http://localhost:3000). Local development uses an in-process PDF quota and requires no provider credentials.

## Verify and release

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Install a browser with `pnpm exec playwright install chromium`, then run `pnpm e2e`. The production build checks its emitted routes and server actions against the public release boundary.

The protected Vercel Preview is the release target. Hosting setup, pricing, operational sign-off and rollback are in the [release checklist](RELEASE.md). See the [data flow](ARCHITECTURE.md) and [release status](ROADMAP.md). The [workspace beta documentation](https://github.com/TIMBENCOMPANY/Fakturas.com/blob/7040387/README.md) describes the separate authenticated product.
