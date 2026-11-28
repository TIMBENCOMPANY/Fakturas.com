# FAKTURAS

Create. Send. Track. Get paid.

A Next.js and Supabase invoicing application for freelancers, agencies and small businesses. The public invoice generator calculates VAT and discounts, previews a template and downloads a PDF. Private workspaces add numbered documents, clients, a service catalog and payment tracking.

## Run locally

Use Node 24 and pnpm 11.1.3. Install with `pnpm install --frozen-lockfile` and start with `pnpm dev`. Visit http://localhost:3000. Public routes work with no provider credentials.

For authenticated use, create a disposable Supabase project. Apply the SQL files under supabase/migrations in filename order. Configure Email OTP by placing `{{ .Token }}` in the Confirm signup and Magic Link email templates. Configure the Auth site URL, delivery and rate limits in that project. Copy .env.example to .env.local and enter the preview project's URL and publishable key. Restart Next after changing configuration.

## Verify

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Install Chromium using `pnpm exec playwright install chromium`, then run `pnpm e2e`. For an existing Chromium installation, set PLAYWRIGHT_CHROMIUM_EXECUTABLE to its executable path. Use a disposable database and controlled email address for hosted lifecycle verification.

## Deploy

Use the development branch on Vercel with the Next.js framework, Node 24 and preview-scoped settings. Never point a preview at a production database. Configure the Resend sender and server secret only after approval to enable delivery. The public site has canonical URLs on fakturas.com and previews send a noindex header. Production promotion is a separate release decision.

See [the architecture](ARCHITECTURE.md) for financial rules, security boundaries and recovery, and [the roadmap](ROADMAP.md) for release status.

For hosted email links, set AUTH_SITE_ORIGIN to the exact HTTPS preview origin and allow its /auth/confirm callback in Supabase Auth Redirect URLs. Code-based sign-in uses the supplied supabase/templates/otp.html template. Supabase Auth email and the separate invoice delivery provider each need a configured sender for general availability. Set RESEND_ENABLED=true only when transactional delivery has been approved and RESEND_API_KEY and RESEND_FROM are configured server-side.

The GitHub disposable workspace workflow starts Supabase locally, captures an OTP in Mailpit and exercises onboarding, issuing, payment tracking, private archive retrieval and export with a synthetic account. This workflow requires a Docker-capable runner.

Optional AI drafting requires operator configuration plus workspace-owner consent. The integration and billing webhook are disabled by default. The [subscription integration guide](lib/billing/README.md) covers sandbox activation, trusted mappings and reconciliation.
