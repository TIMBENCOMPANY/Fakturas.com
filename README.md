# FAKTURAS

Create. Send. Track. Get paid.

A Next.js and Supabase invoicing application for freelancers, agencies and small businesses. The public invoice generator calculates VAT and discounts, previews a template and downloads a PDF. Private workspaces add numbered documents, clients, a service catalog and payment tracking.

## Run locally

Use Node 24 and pnpm 11.1.3. Install with `pnpm install --frozen-lockfile` and start with `pnpm dev`. Visit http://localhost:3000. Public routes work with no provider credentials.

For authenticated use, create a disposable Supabase project. Apply the SQL files under supabase/migrations in filename order. Configure Email OTP by placing `{{ .Token }}` in the Confirm signup and Magic Link email templates. Configure the Auth site URL, delivery and rate limits in that project. Copy .env.example to .env.local and enter the preview project's URL and publishable key. Restart Next after changing configuration.

## Verify

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Install Chromium using `pnpm exec playwright install chromium`, then run `pnpm e2e`. For an existing Chromium installation, set PLAYWRIGHT_CHROMIUM_EXECUTABLE to its executable path. Use a disposable database and controlled email address for hosted lifecycle verification.

## Deploy

See the [production configuration, monitoring and rollback procedure](RELEASE.md) for the offline preflight and launch sequence.

Use the development branch on Vercel with the Next.js framework, Node 24 and preview-scoped settings. Never point a preview at a production database. Configure the Resend sender and server secret only after approval to enable delivery. The public site has canonical URLs on fakturas.com and previews send a noindex header. Production promotion is a separate release decision.

See [the architecture](ARCHITECTURE.md) for financial rules, security boundaries and recovery, and [the roadmap](ROADMAP.md) for release status.

For hosted email links, set AUTH_SITE_ORIGIN to the exact HTTPS preview origin and allow its /auth/confirm callback in Supabase Auth Redirect URLs. Code-based sign-in uses the supplied supabase/templates/otp.html template. Supabase Auth email and the separate invoice delivery provider each need a configured sender for general availability. Set RESEND_ENABLED=true only when transactional delivery has been approved and RESEND_API_KEY and RESEND_FROM are configured server-side.

### Transactional email preparation

Professional email and Resend are deferred. The future official address is `contact@fakturas.com`. This project reservation does not provision a mailbox. The settings below are for a future operator-approved activation.

| Channel | Configuration to stage | Acceptance check after activation approval |
| --- | --- | --- |
| Supabase Auth | In the dedicated preview project, use the verified auth sender address, SMTP host `smtp.resend.com`, port 465 with TLS, username `resend`, and a dedicated sending-only key as the SMTP password. Apply the confirmation and magic-link templates and disable link tracking for auth mail. | Request sign-in with an approved external test inbox. Check the code and then a fresh link in the initiating browser, plus sender authentication in the received headers. |
| Invoice delivery | Keep `RESEND_ENABLED=false`. Stage a distinct sending-only key for the approved invoice sender in Vercel Preview and set `RESEND_FROM` to that verified mailbox. Store both channel credentials in their provider settings. | With approval, issue a synthetic invoice, send it to the controlled inbox, check the PDF and compare the provider receipt and app status. A retry must produce one accepted message. |

The domain owner must publish the SPF and DKIM records issued for the chosen sender domain and verify them in Resend. Review DMARC alignment and suppression handling before customer delivery. Roll back invoice delivery by setting the feature flag to false and redeploying the preview. Reverting custom Auth SMTP restores the default sender's recipient restrictions. [Resend SMTP settings](https://resend.com/docs/send-with-smtp) · [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

The GitHub disposable workspace workflow starts Supabase locally, captures an OTP in Mailpit and exercises onboarding, issuing, payment tracking, private archive retrieval and export with a synthetic account. This workflow requires a Docker-capable runner.

Optional AI drafting requires operator configuration plus workspace-owner consent. The integration and billing webhook are disabled by default. The [subscription integration guide](lib/billing/README.md) covers sandbox activation, trusted mappings and reconciliation.

## Hosted beta

The Vercel Preview on the development branch uses the dedicated EU Supabase project. Use the stable [beta sign-in](https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app/login) so the initiating browser and PKCE callback share a cookie origin. Vercel deployment protection requires team access or a preview sharing link. In Supabase Auth, use this exact branch origin as the Site URL and its /auth/confirm path as the redirect allowlist entry.

In the workspace document editor, Save draft preserves an unfinished invoice or quote. Open it again from Documents. Issuing a saved draft allocates its number and removes the draft in one transaction. On an issued invoice, owners can configure a monthly review date and payment reminder. Due invoices are issued on owner confirmation. The review queue sends no automatic emails.

The [billing guide](lib/billing/README.md) covers the disabled Paddle sandbox subscription adapter and its trusted workspace mappings. Merchant subscription billing is separate from settling customers’ invoices.
