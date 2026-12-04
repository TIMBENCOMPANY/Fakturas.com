# Public-tools architecture

The Next.js application serves localized HTML for public pages and a client-side invoice editor. The route manifest and server-action assertions in `scripts/check-public-build.mjs` run on every production build. The sole application API route is `POST /api/document-pdf`. Private Next.js folders preserve the earlier workspace source while excluding its controllers from the build.

## Drafts, tax and PDF export

The editor holds invoice details in React state. The calculators evaluate entries in the browser. The financial model in `lib/documents/model.ts` parses amounts into scaled integers, rounds the extended line amount, subtracts the rounded discount and applies VAT to the discounted base. Currency precision comes from the selected currency. A user supplies the invoice number and applicable tax rate.

Export sends the draft as JSON to a same-origin Node route. The route checks origin, request type, quota and a 96,000-byte body limit before rendering. It returns a PDF attachment with `Cache-Control: no-store`. The downloaded copy belongs to the visitor. The application creates no customer account, database invoice, stored file or share link.

## Hosted admission and logging

Vercel forwards its workload identity and trusted client address to the quota Edge Function. The function verifies the signature and the team, project and environment. It computes a date-scoped HMAC of the IP and submits that tag to a single locked PostgreSQL budget row. The database allows 15 attempts per client and 120 across the deployment per UTC minute. The next accepted request in a new minute replaces the previous counters. Cleanup is request-driven, so inactive projects can retain their last counters longer. Only technical request metadata reaches the quota backend. Infrastructure providers may keep separate operational logs.

The database credential stays inside the Edge Function. Vercel Production needs only a server-side quota project reference and platform-issued identity. Quota denial returns 429 and a failed or unverifiable admission returns 503. These controls govern PDF work. Vercel serves the public HTML and static assets separately.

## Recovery

Pin the source SHA, dependency lockfile, Edge Function, quota schema, Vercel workload binding and current domain assignment. After approval, recreate an empty quota project using the release checklist, bind its fresh counters to the correct environment and monitor rate-limited responses. Users retain their own PDF downloads. Do not import customer tables, archives or historical client tags into the quota project. The previous SaaS architecture and offsite recovery procedure apply before reopening persistent workspaces. [Workspace architecture](https://github.com/TIMBENCOMPANY/Fakturas.com/blob/7040387/ARCHITECTURE.md) · [Workspace backup policy](BACKUPS.md)

## Invoice trust boundary

The optional invoice trust layer uses authenticated issuance, reviewer-controlled KYB decisions and separate lookup and renderer roles. See [invoice trust architecture](INVOICE-TRUST.md) for the protocol, evidence, privacy boundary and market-specific integration design.
