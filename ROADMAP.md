# FAKTURAS delivery roadmap

## Isolated authentication rehearsal

The [authentication and SMTP rehearsal](staging/auth-mail/README.md) tracks the project allocation, costs, five-language email proofs and external delivery gates. The separate V3 pilot candidate retains database-enforced enrollment. Hosted validation awaits an empty project, protected preview and isolated sender credential. Earlier Mailpit receipt is evidence for local SMTP only.

## Reference invoice and local accounts

Signature, Meridian and Pavilion lead the 14-template library. Their Dark, Light and Eco Print specimens use the same layout as the corresponding PDF. The gallery contains 210 localized specimens. Local logo processing validates PNG or JPEG sources and keeps an optimized PNG in the draft. The platform mark and optional issuer artwork occupy separate positions. Existing document IDs remain valid. The forward migration extends the authenticated issuance function’s template allowlist and can be evaluated separately from the anonymous PDF tool.

The loopback-only account profile offers freelancer and business registration, confirmation and password sign-in. It uses a disposable provider, synthetic identities and local SMTP capture. A hosted account launch requires separate approval, isolated Auth infrastructure, verified redirect origins and a tested external mail sender. Billing and Verified activation are outside this release.

Local validation passed lint, type checking, the public production build, 73 unit and integration tests, 50 public browser tests and two isolated account browser tests. A business account completed registration in Chromium through actual SMTP receipt in Mailpit, confirmation, session reload, sign-out and password sign-in. A separate freelancer account completed the provider flow. Unconfirmed accounts were denied password sign-in. Delivery to an external mailbox remains untested.

## Template library and PDF edition

The 12 existing template URLs now showcase localized A4 specimens rasterized from the invoice exporter. The full-page viewer and generator carry the selected Light, Dark or Eco Print mode through to the document. The editor and PDF exporter share the template header geometry.

After changing a template or its printable copy, run `node scripts/generate-template-samples.mjs` with Node 24, the installed project dependencies and Poppler’s `pdftoppm` on PATH. Review each template across the five languages and three modes. The public gallery serves these files without invoking the PDF endpoint. The release gate is owner review of English and Arabic desktop and mobile captures.

## About and Contact editorial candidate

The owner-supplied office concept has a localized caption and two self-hosted WebP sizes. The decorative Contact map uses public-domain [Natural Earth land outlines](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).

Direct website messaging is closed. The monitored mailbox is available through a mail link. Before enabling submission, configure the sender and destination, enforce server-side validation, deployment-wide rate limits and bot filtering, and verify receipt plus failure handling end to end. Display delivery confirmation only for a substantiated delivery state.

## Editorial design review

Based on production commit `f63de18`, this candidate simplifies public navigation, replaces the homepage print controls and statistics with a localized invoice specimen, and refines Arabic typography using the existing self-hosted IBM Plex Sans Arabic files. The editor retains all three paper modes. Review the English and Arabic desktop and mobile captures before authorizing a deployment.

## Premium public site candidate

The public redesign branches from live release `e529029`. It combines dark-only site navigation, localized account entry pages, revised About and Contact pages, and currency selectors that distinguish currencies sharing a symbol. Anonymous document tools retain their paper appearance settings. Review the candidate before production deployment. Publishing a verified YouTube channel and opening private workspace access remain separate release decisions.

## Digital presence release · December 5, 2026

The public candidate includes the interface polish from `4a83b50` on top of serving commit `c056fd3`. The monitored mailbox and four verified social accounts appear across the five public languages. GA4 property 567349495 uses stream 16482444325 and measurement ID G-NQ95J6SS1T. Enhanced measurement is off. Container GTM-N486WRQX holds unpublished version 2 for four allowlisted actions. The later historical notes about a reserved mailbox and outstanding Analytics provisioning describe prior releases. The V3 pilot and Verified stay on separate branches.

Production approval, activation and live event verification are outstanding. See [release and rollback](RELEASE.md).

## Public interface polish

The feature branch adds tab-scoped website appearance, grouped tools, a keyboard-accessible full-page template preview and twenty localized About, Help, Contact and FAQ URLs. Homepage counts come from the supported templates, currencies and languages. The footer links to the verified project and status repositories. The contact page directs invoice recipients to the issuer and keeps the reserved mailbox unpublished. The owner published Google’s DNS verification record. Search Console confirmed domain ownership and successfully processed the production sitemap with 135 discovered URLs. The candidate adds 20 URLs to that same sitemap. A dedicated GA4 account still requires explicit authorization to provision. The published privacy notice keeps live Analytics collection disabled.

## V2 product review

The owner approved the V2 privacy notice on December 4, 2026 for English, French, Spanish, Arabic and German. All five versions cover device storage, PDF rendering, local calculators, request limits and disabled analytics.

The V2 candidate starts from the reviewed public design commit `a992c77`. Local acceptance covers each new document type and calculator, browser-only draft storage, print modes, logo upload, QR encoding, multilingual URLs and the public route inventory. Review the revised draft-storage notice with the screenshots before approving a production build. Existing production PDF admission and the private SaaS routes retain their release gates.

The six additions bring the sitemap to 135 public URLs. QR destinations were decoded from sampled Light, Dark and Eco Print PDFs, and a four-page Dark export retained its footer on every page. Chrome print checks covered A4, RTL Letter and 100 line items. Local draft storage requires an explicit save and an explicit restore; delete removes the browser copy. Paid tiers are marked Coming Soon. The production domain continues to serve the previously approved release until the owner approves promotion.

### Mobile rendering and Google configuration

The document shell preloads the self-hosted heading font for the page language. In three cold local mobile visits per language, median homepage LCP was 2.16 s (EN), 1.57 s (FR), 1.25 s (ES), 2.24 s (DE) and 1.14 s (AR). The slowest German run was 3.28 s. Chrome confirmed IBM Plex Sans Arabic rendered the Arabic headline. These measurements used a 390 px viewport, 4× CPU slowdown, 80 ms latency and 200 KB/s download throughput. Confirm field performance after launch.

- For the URL-prefix property `https://fakturas.com/`, set the dedicated HTML verification token in `FAKTURAS_GSC_VERIFICATION` for the approved production build. For a domain property, use Google's DNS verification. Once the owner has access, submit `https://fakturas.com/sitemap.xml` and inspect one URL per locale. [Search Console ownership verification](https://support.google.com/webmasters/answer/9008080)
- GA4 collection is disabled. Run `node scripts/check-ga4-readiness.mjs` offline to check the four synthetic public-tool actions. With a dedicated FAKTURAS stream ID and a server-side Measurement Protocol secret, use `--validate-with-google` to send synthetic data to Google's debug endpoint. Debug validation checks the payload format. Live reporting requires a separately approved collection and consent configuration. Exclude free-text fields, QR destinations, logos, document totals, signatures and query strings. [Google event validation](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events)

## Public design review

The design branch starts at the live public-tools release `0e2441f`. Review the local desktop and phone captures before promoting a new build. The original rollback deployment is `dpl_C6t6PGG1YaYyUKpRAmsxHwG2KsdC`; the live public-tools release is `dpl_BKR9fttNJYMM48UxfPyiLAVc24pX`.

Arabic pages use locally served IBM Plex Sans Arabic regular and semibold with the bundled SIL Open Font License. The generator keeps the selected template when switching language from its mobile menu.

The homepage presents an invoice sample with the official mark. Tools links to the generator, template library and calculators. Pricing keeps Free available and marks each future tier in all five languages. Twelve print designs share their accent geometry between gallery previews, the editor and PDF export. Local verification includes custom-color PDFs for every template, full-sheet visibility on narrow screens, localized metadata for all 105 public URLs and checks for disabled private routes. Production approval follows screenshot review.

## Current candidate · anonymous public tools

The `release/public-tools-only` branch freezes the five-language generator, 12 templates, PDF export and two calculators for protected Preview. Pricing presents the tools as free and lists future paid plans. Customer sign-in, workspace persistence, stored files and paid provider routes are excluded from the emitted application. The route and server-action manifests enforce that boundary at build time.

- Public navigation, FAQs, privacy, terms and structured data describe anonymous use. Tests check the documented public URLs, brand mark, language direction, canonical URLs, reciprocal alternates and the absence of links into private workflows.
- December 4 release preparation verified the November Vercel invoice as paid on Pro. FAKTURAS uses fixed Standard build machines, queues concurrent builds and restricts automatic Git deployments to main and release branches. The tested cost changes affect CI and build configuration.
- The dedicated production quota project in eu-west-1 was quoted at USD 0/month. Signups and anonymous sign-ins are off. The project has zero users and buckets. Its quota RPC denies anonymous execution, and an isolated SQL transaction verified the per-client limit before rolling back. The deployed function rejects unsigned requests with HTTP 401. The server-side project reference is scoped to Vercel Production and both legacy Supabase browser variables are scoped to Preview.
- The original main and backup revisions are both `1e9a780a6f9a52d052313970d3b453c792541825`. The existing domain rollback target is `dpl_C6t6PGG1YaYyUKpRAmsxHwG2KsdC`. Recheck the assignment immediately before any authorized traffic change.
- The public-tools release completed its production PDF check, staged notice approval, GitHub incident notification drill and traffic approval. Email is deferred. [Release checklist](RELEASE.md)

Hosted tools preview verification rendered all 12 layouts across the five document languages, returned 404 for private routes and rejected the 16th request in a minute with Retry-After. The homepage invoice sample uses dark total text on light paper after the accessibility check caught insufficient contrast.

## Historical workspace development

The entries below record the earlier SaaS beta and its controlled release candidate. Their workspace enrollment, email, database and backup procedures apply to that separate product. [Earlier release runbook](https://github.com/TIMBENCOMPANY/Fakturas.com/blob/7040387/RELEASE.md)

1. Identify the canonical repository and default-branch revision, audit tracked source, preserve that revision on a remote backup branch, then branch for development. Verify both refs.
2. Establish a reproducible Next.js build, brand assets, public design system, pricing, template catalog and crawl controls.
3. Implement authenticated workspaces, tenant-scoped data, business settings, clients, services and entitlement controls. Validate with independent tenant identities.
4. Connect the invoice and quote editor to deterministic currency calculations, transactional numbering, immutable document snapshots, PDF rendering and status tracking.
5. Integrate opt-in transactional delivery, private sharing, export/deletion and admin controls. Keep paid features disabled pending approval.
6. Run unit, database integration, mobile and desktop browser tests, accessibility checks, lint, type checks and production build. Deploy an isolated Vercel preview and smoke-test the complete lifecycle before release.

## Initial rebuild verification

- Preserved TIMBENCOMPANY/Fakturas.com main at 1e9a780a6f9a52d052313970d3b453c792541825 on the verified remote backup/pre-rebuild-2026-11-29 branch. Development proceeds on dev/saas-rebuild-2026-11-29.
- Replaced Vite/Express with Next.js App Router, pinned packages and introduced CI. Built the homepage from the provided reference, incorporated the supplied logo, and published the public generator, pricing and 12 template pages.
- Implemented sign-in, workspace onboarding, directories, invoice and quote issue, quotas, PDF generation, payment status, revenue by currency, private archives, expiring share links, audit history, export and erasure. Workspace navigation supports English, French, Spanish, Arabic and German. Full content translation is pending.
- Created fakturas-rebuild-preview in eu-west-1; Supabase quoted $0/month at provisioning. Applied schema and Storage policies. Verified the private bucket and administration/export/erasure functions. Provider advisors identify intentionally private deny-by-default tables and privileged RPCs; maintain authorization tests as these change.
- Local release checks passed lint, TypeScript, production build, 24 unit/integration tests and ten browser tests. Axe and overflow checks cover the homepage, pricing, privacy, template catalog, template detail, generator and login at 360, 768 and 1440 pixels.
- GitHub Actions ran the additional browser lifecycle on disposable Supabase with captured mail, including OTP sign-in, onboarding, issue, payment, signed archive download and export. The first public PDF browser run caught a reverse-proxy origin mismatch. Fixed it, added regression tests and verified the download locally.
- Vercel built a preview of the branch. Its public homepage responds successfully. At this milestone the connector returned 403 for preview environment writes. The hosted beta follow-up below records the subsequent configuration.
- Implemented opt-in draft suggestions and signed subscription webhook reconciliation using mocked providers. Both are disabled by default. Verified a hosted invoice calculation and cross-tenant visibility inside a rolled-back transaction. Release candidate 7576939 passed [Verify](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46193200990) and [Disposable workspace integration](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46193201293). The [Vercel preview](https://fakturas-oz0b6ddjy-tim-ben-s-projects.vercel.app) returned HTTP 200 for the generator, template library, login and robots.txt. Confirmed the preview crawler exclusion. At this milestone the environment-variable handoff was still pending. Production dependency audit reported no known advisories at verification time. Production rollout requires operational restore validation, chosen retention and tax settings, verified mail sender and explicit promotion approval. Recurring jobs, reminders and online payment processing are future integrations.

## Hosted beta follow-up

- Rebuilt the preview after the Supabase environment variables were set. The stable branch login now accepts sign-in requests. Vercel deployment protection is enabled. The exact beta Site URL and callback were entered on the dedicated Supabase project.
- Added revision-checked private drafts, atomic saved-draft issuance, owner-reviewed monthly invoice schedules and a payment reminder queue. Workspace exports include drafts, schedules and occurrences. Resend, AI and Paddle remain disabled. The Paddle sandbox adapter and existing Stripe adapter share a unique workspace binding.
- Updated workspace mobile navigation and the generator. All 12 HTML templates and server-rendered PDFs use the supplied brand identity. Added visible answers about invoice calculations, quote conversion and PDF downloads, plus breadcrumb structured data on template pages.
- Verified hosted RLS across 18 application tables and zero anonymous direct table reads. Hardened internal rate counters and restricted archive signing to owners while preserving authorized file reads. Amount parity tests cover all 21 supported currencies. Supabase advisors still flag privileged RPC entry points, deny-by-default internal tables and password leak protection. The app's sign-in flow uses email OTP or PKCE links.
- Commit bcf024c passed [release checks](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46197109027) and [the two authenticated browser journeys](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46197109006). The candidate passed lint, type checks, 35 unit/integration tests, production build and ten public browser tests. CI also completed OTP and PKCE sign-in, draft resumption, issue, schedules, quote conversion, payments, share revocation, private archives, settings, admin audit, export and account erasure on disposable Supabase. A previous CI run caught a numeric conversion error on the schedule detail page; the fix is covered by a rendered currency assertion. Production promotion, paid-service activation, customer payment collection, unattended email dispatch, restore drills and complete translations are separate release decisions.

### Hosted verification and release checklist

- [x] All 13 migrations match the dedicated preview project. In a rolled-back transaction, two synthetic identities verified draft issuance, VAT rounding, recurring issuance idempotency, reminder eligibility, payment and quote status, share revocation, export and tenant isolation.
- [x] The protected [branch preview](https://fakturas-com-git-dev-saas-rebuild-2026-11-29-tim-ben-s-projects.vercel.app) generated a parseable PDF from every template, required sign-in for /workspace and disallowed crawler indexing. One throttled 390px Chrome homepage sample recorded LCP 712 ms and CLS 0.00033. Field Core Web Vitals require real traffic.
- [x] The operator completed hosted sign-in. After a dashboard reload, the dedicated Supabase project showed the stable HTTPS branch origin as its Site URL and exactly one redirect, the same origin followed by `/auth/confirm`.
- [ ] Before inviting external testers, arrange preview access and verify Auth email delivery for their addresses. Vercel deployment protection remains enabled. The default Supabase sender can restrict recipients.
- [ ] Before production, approve jurisdictional tax and retention settings, supported launch languages, provider agreements and production promotion. Verify any future paid integration in its approved sandbox before enabling it. Monthly issuance and payment reminders currently use owner review.

## Final beta audit

- [x] Restored a disposable Supabase database and private archive onto a second, empty stack in [the recovery job](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46197823831/job/141142954715). Recovery and verification took 21 seconds for the synthetic fixture. Two identities signed in again, the workspace export matched, the recovered USD invoice totaled 53.98, the next number was INV-00002, and the restored PDF matched its SHA-256 digest. Cross-tenant database and file reads remained denied.
- [ ] Before customer data is accepted, provision encrypted off-site database and object backups, set retention and recovery objectives, and measure restore time with representative data volume. The disposable drill exercises the recovery procedure on synthetic data.

- A fresh catalog query on the hosted preview found RLS enabled on all nine public tables and all nine private tables. Neither schema grants anonymous table reads. The sole anonymously executable privileged function in the public schema reads a shared document by its expiring token. The production dependency audit reported zero known advisories.
- Supabase flags privileged RPCs, policy-free internal tables, disabled leaked-password protection, unindexed foreign keys and unused indexes. The beta uses email sign-in. Review RPC grants on migration changes, and check index usage against representative traffic before widening access. The public PDF route also has a per-instance request limit. Confirm deployment-wide abuse controls and alerting before an unrestricted public launch. [Database advisor guidance](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Password protection guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [x] Release candidate `d42f6bf` passed lint, type checking, 37 unit/integration tests, a production build and 10 public browser tests. Both authenticated journeys and the recovery job passed on disposable Supabase. Browser checks cover axe and viewport overflow on phones, tablets and desktops. Regression checks cover the production sitemap rule, workspace page titles and keyboard skip navigation. [Release CI](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46198314083) · [Workspace and recovery CI](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46198314031)
- [x] The protected hosted branch generated parseable PDFs for all 12 templates, redirected signed-out workspace requests to login, and served preview crawl exclusions. Three cold-cache 390 px Chrome lab navigations with 4× CPU slowdown and 80 ms simulated latency measured homepage LCP of 600–940 ms (median 684 ms), CLS 0.00033 and zero horizontal overflow. Field interaction and loading metrics require representative user traffic.
- [x] Prepared separate Supabase Auth SMTP and invoice sender configuration. Invoice delivery now requires a provider acceptance ID before marking a document sent. Regression tests cover missing receipts and viewer permission. No live invoice was emailed. [Sender settings and acceptance checks](README.md#transactional-email-preparation)
- [ ] Before wider access, complete a manual assistive-technology review of the authenticated editor, monitor field performance and delivery failures, and assign an operator to rollback and recovery. Review translations for the intended launch languages. Schedule production promotion separately.

## Multilingual beta

- [x] Localize the public site, sign-in, onboarding, workspace and invoice builder in English, French, Spanish, Arabic and German. Language-specific landing pages use static rendering, canonical URLs, reciprocal language alternatives and direction-aware HTML. The sitemap includes 85 public URLs. Preview deployments retain crawler exclusions.
- [x] Refine the black-and-gold homepage, the revenue dashboard and the document list. Owners can review monthly issuance, saved drafts, plan and audit events. Document status filters run inside the active workspace query and carry through pagination.
- [x] Support independent interface and document languages, exact localized decimal entry, customizable accents, and A4 or US Letter output across 12 templates. Older document snapshots retain the English/A4 defaults. Arabic PDFs use bidirectional text layout for mixed Arabic, Latin, currency and invoice numbers.
- [x] Persist language at workspace creation. The preview migration grants authenticated users column-level permission to insert a locale under the existing owner policy. A catalog check confirmed that anonymous locale insertion and authenticated plan insertion are both denied.
- [x] Add a request-error event for native runtime logs and retain the isolated recovery workflow. AI drafts and subscription handlers use their existing opt-in settings and mocked provider checks. The AI adapter rejects HTTP redirects when sending a prompt.
- [x] Reserve `contact@fakturas.com` in the project documentation as the future official address. Mailbox provisioning, DNS, Resend and professional Auth SMTP are deferred. The existing beta sign-in flow remains available.
- [x] Candidate `3ba850b` passed lint, TypeScript, the production build, 39 unit/integration tests, 12 public browser tests and two authenticated journeys. Tests exercised French PKCE onboarding, switching an existing workspace to Arabic, filtering paid documents, preserving a draft across interface languages, and exporting French Letter PDFs. The isolated database and private archive recovery drill took 23 seconds. The updated production dependency lockfile had zero known advisories. [Release CI](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46201391430) · [Authenticated workflows and recovery](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46201391416)
- [x] Verified the protected beta's localized HTML, private sign-in boundary, crawl exclusion and all 12 downloadable PDFs. One throttled Chrome homepage navigation per language at 390 px measured LCP of 0.95 s (EN), 1.58 s (FR), 1.83 s (ES), 4.03 s (AR) and 2.51 s (DE). Each sample had zero CLS and no horizontal overflow. Measure Arabic and German loading on representative devices before broad rollout. Human linguistic review and manual screen-reader testing remain release tasks.

## Mobile and invoice-tool release

- [x] Publish the invoice generator, VAT calculator and invoice discount calculator in EN, FR, ES, AR and DE. Localized worked examples use the same rounding model as the builder. The public sitemap now lists 100 unique URLs with canonical and reciprocal language metadata.
- [x] Audit all 12 invoice layouts in desktop and mobile previews and download each as a PDF. Allow more room for translated PDF headers and three-decimal totals. Preserve a partially entered line when importing a catalog product.
- [x] Check all 100 sitemap entries and five localized sign-in screens at 390 and 1440 pixels on the protected branch. Collect a screenshot per route and width, and assert a single main heading, the expected language and direction, matching public canonical and no horizontal page overflow. Run `scripts/audit-preview-pages.mjs` with a protected preview entry to reproduce the local gallery.
- [x] Verify each published plan quota at its final available issuance, retry that issuance and reject the next document. Unit tests exercise the offline production preflight with invalid destinations, public secrets and enabled providers. The release runbook covers environment separation, protection of the public PDF endpoint, observability, database recovery and rollback. [Release runbook](RELEASE.md)
- [x] On mobile, keep every workspace navigation destination visible and identify schedule detail pages under Documents. The dashboard links to reviews due today or earlier within the active workspace. Onboarding uses localized document titles. Capture onboarding and the 11 workspace screen types at 390 and 1440 pixels against synthetic accounts; run WCAG-tagged axe checks on each workspace screen.
- [x] Reduce first-load work by inlining critical route styles, deferring the interactive calculator bundle to its pages and using one Latin brand font on mobile. The Arabic homepage fetched zero font bytes; German fetched 25,136 bytes. On candidate `0948bf3`, five cold protected-preview Chrome visits per language at 390 pixels, 4× CPU and 80 ms latency measured Arabic LCP of 2.368 s median / 2.396 s p75 / 2.840 s maximum and German 1.680 s / 2.296 s / 3.340 s. Both p75 values met 2.5 s; individual samples and earlier candidates exceeded it. These lab results require confirmation with representative devices and field traffic.
- [x] Candidate `0948bf3` passed lint, type checking, 46 unit/integration tests, the production build and 14 public browser tests. Three authenticated journeys passed on disposable Supabase, including editor writes, viewer restrictions, owner-only administration and export, PKCE onboarding, paid status, private archive access and revocation. The isolated database and private-file restore took 21 seconds. [Release CI](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46207388855) · [Authenticated audit, screenshots and recovery](https://github.com/TIMBENCOMPANY/Fakturas.com/actions/runs/46207388911)
- [ ] Launch gates: check native-language wording and screen-reader use on representative devices; confirm field LCP by language as traffic permits; assign offsite backup ownership, retention and alert delivery; configure and verify deployment-wide public PDF rate limiting; review tax and privacy requirements for the selected markets; obtain separate production cutover approval. Professional email, OpenAI and paid billing remain deferred. Reserve `contact@fakturas.com` for future use.

## Controlled public release candidate

- [x] Freeze feature scope. Only Free enrollment is offered; Starter, Pro and Business are labeled coming soon across EN, FR, ES, AR and DE. Updated privacy and terms cover the current product, manual tax settings and the limits of PDF invoicing. The localized terms bring the public sitemap to 105 routes. Extend route checks for reciprocal hreflang, canonical URLs, official branding and structured data.
- [x] Reject cross-environment Auth origins and unsafe Vercel build settings. Preview must use the dedicated beta project. Production requires its independently approved project reference and canonical origin. Both environments enforce disabled Resend, OpenAI and billing flags. Keep `contact@fakturas.com` reserved.
- [x] Bind anonymous PDF admission to Vercel workload identity and the destination database environment. The protected RC returned a valid PDF and HTTP 429 on request 16. Add only a keyed client tag to the bounded counter. The isolated release jobs cover tenant permissions and recovery with a separate identity.
- [x] Encrypt synthetic database and archive backups with age. Retrieve the ciphertext, reject a modified copy and restore the authenticated archive into a fresh test project. An independent operational offsite destination remains an owner dependency. Add an opt-in availability monitor, a production Auth read-back command and an identified rollback target. [Recovery policy](BACKUPS.md) · [Cutover procedure](RELEASE.md)
- [ ] Owner gates for public traffic: provision the isolated production backend, confirm external pilot sign-in and quota binding, approve launch markets and reviewed legal identities/contact details, resolve native-language and assistive-technology sign-off, complete the independent offsite drill, confirm operator alert delivery and authorize cutover. Production state has not been changed by this release preparation.
