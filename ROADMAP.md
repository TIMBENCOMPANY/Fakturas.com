# FAKTURAS delivery roadmap

1. Identify the canonical repository and default-branch revision, audit tracked source, preserve that revision on a remote backup branch, then branch for development. Verify both refs.
2. Establish a reproducible Next.js build, brand assets, public design system, pricing, template catalog and crawl controls.
3. Implement authenticated workspaces, tenant-scoped data, business settings, clients, services and entitlement controls. Validate with independent tenant identities.
4. Connect the invoice and quote editor to deterministic currency calculations, transactional numbering, immutable document snapshots, PDF rendering and status tracking.
5. Integrate opt-in transactional delivery, private sharing, export/deletion and admin controls. Keep paid features disabled pending approval.
6. Run unit, database integration, mobile and desktop browser tests, accessibility checks, lint, type checks and production build. Deploy an isolated Vercel preview and smoke-test the complete lifecycle before release.

## Progress

- Preserved TIMBENCOMPANY/Fakturas.com main at 1e9a780a6f9a52d052313970d3b453c792541825 on the verified remote backup/pre-rebuild-2026-11-29 branch. Development proceeds on dev/saas-rebuild-2026-11-29.
- Replaced Vite/Express with Next.js App Router, pinned packages and introduced CI. Built the homepage from the provided reference, incorporated the supplied logo, and published the public generator, pricing and 12 template pages.
- Implemented sign-in, workspace onboarding, directories, invoice and quote issue, quotas, PDF generation, payment status, revenue by currency, private archives, expiring share links, audit history, export and erasure. Workspace navigation supports English, French, Spanish, Arabic and German. Full content translation is pending.
- Created fakturas-rebuild-preview in eu-west-1; Supabase quoted $0/month at provisioning. Applied schema and Storage policies. Verified the private bucket and administration/export/erasure functions. Provider advisors identify intentionally private deny-by-default tables and privileged RPCs; maintain authorization tests as these change.
- Local release checks passed lint, TypeScript, production build, 15 unit/integration tests and seven browser tests. Axe and overflow checks cover four public routes at 360, 768 and 1440 pixels.
- GitHub Actions ran the additional browser lifecycle on disposable Supabase with captured mail, including OTP sign-in, onboarding, issue, payment, signed archive download and export. The first public PDF browser run caught a reverse-proxy origin mismatch. Fixed it, added regression tests and verified the download locally.
- Vercel built a preview of the branch. Its public homepage responds successfully. Connecting the private workspace to the new database requires preview environment write access. The connector returned 403. CLI sign-in was requested.
- Implemented opt-in draft suggestions and signed subscription webhook reconciliation using mocked providers. Both are disabled by default. Verified a hosted invoice calculation and cross-tenant visibility inside a rolled-back transaction. Final CI and preview smoke checks are in progress. Production rollout requires operational restore validation, chosen retention and tax settings, verified mail sender and explicit promotion approval. Recurring jobs, reminders and online payment processing are future integrations.
