# Architecture

FAKTURAS is a Next.js App Router application backed by Supabase Auth, PostgreSQL and private Storage. Vercel runs the web application and Node PDF routes. Deploy this branch with its own environment and database.

## Original project audit

The source snapshot at 1e9a780 contains a Vite SPA, Express AI endpoint, React authentication screens, dashboard components, two marketing images and client-side jsPDF export. The dashboard synchronizes invoices and clients while also persisting them and payments in localStorage. Several interactions populate synthetic invoices and dashboard metrics. The repository tree contains no database migrations, RLS policy definitions, automated test suite or CI workflow. The source alone cannot establish policies on an existing hosted database. The backup branch preserves the original Git history and assets. Data stored in users’ browsers requires a separate, consent-based import process before any customer migration.

## Lifecycle and trust boundaries

Public visitors can explore templates and render a draft without signing in. Authenticated requests resolve workspace membership from the verified Supabase identity. Browser selections are identifiers. Database policies and role checks grant access. Tenant writes use the caller's session. Ordinary workspace requests use the publishable key and user session. If the isolated subscription webhook is activated, provision its server-only billing credential as described in the [billing guide](lib/billing/README.md).

Issued documents contain seller and client snapshots. A database transaction locks the workspace, checks its plan quota, allocates an invoice or quote number and persists the snapshot. A request UUID makes retries safe. The database recomputes the amount. The editor calculates line values with scaled integers and the PDF renders the same domain model. Report amounts per currency, without estimating exchange rates.

## Integration boundaries

Resend is an operator-enabled server-side delivery provider. Provision and verify a sending domain before enabling delivery. Future payment webhooks must validate the provider signature against the raw body and deduplicate by external event ID. Reconcile paid amounts, currency and workspace invoice ID before recording settlement. A billing webhook can change plan entitlements only after resolving a trusted provider-customer mapping.

Recurring invoices and reminders require a durable job table with a unique occurrence key, a tenant-scoped recipient and a retry policy. The optional OpenAI Responses adapter accepts an explicitly submitted work description. Model output is validated as draft line items for review. Operators must enable the integration and select a model, and each workspace owner must opt in. Database counters cap calls at ten per user and twenty-five per workspace per UTC day. Paid provider calls remain disabled in the preview.

## Backup and recovery

Use the provider's database backup or a consistent encrypted pg_dump and separately copy private Storage objects. Record schema version, object inventory and recovery timestamp together. Keep backups in an access-controlled location outside the deployment. Define retention and recovery objectives with the operator before accepting customer data. Restore into an isolated project, compare per-workspace record counts, verify document sequence continuity, render a sample PDF and check access with two separate test users. Reconcile archived files and delivery state before switching traffic. A Git branch preserves source code only.

## Privacy operations

Restrict customer data in logs. Use audit identifiers and action names for operations, and redact invoice contents, authentication codes, provider keys and share links. Workspace export and deletion are owner operations. Review accounting retention, controller details, processor agreements, regional hosting and backup expiry before enabling deletion for live customers. No certification or jurisdiction-specific legal opinion is asserted.

## Scheduling and payment handoff

The document detail view supports repeating an issued invoice and turning a quote into a fresh invoice. It loads the source through the caller's workspace, copies the commercial terms and starts a new issue date, due date and request UUID. A future recurrence worker should use one stable request UUID per (schedule, due occurrence), run the same issue transaction, and advance its cursor only after the document ID is durable. The monthly entitlement applies to each occurrence.

The document list derives overdue status from the UTC calendar date and the stored due date. A future reminder job should re-read the current payment status and the tenant's delivery preference immediately before sending. Persist a unique (document, reminder stage, due date) key and provider acceptance ID to handle retries. Automatic dispatch is disabled.

Online invoice collection is separate from SaaS subscriptions. When connecting a payment provider, bind a payment intent to an immutable document, amount in minor units, currency and workspace. Confirm settlement on a verified webhook and record a unique provider transaction before changing invoice status. A browser redirect can display progress but cannot authorize settlement.

## Draft editing and review queues

A workspace can hold 100 unpublished invoice or quote drafts. Writers save against a revision, allowing an identical retry and rejecting conflicting edits. Issuing locks the workspace, verifies the revision, calls the existing numbering and entitlement transaction with the draft ID as the idempotency key and removes the draft. Drafts, schedules and issued occurrences are included in owner exports and follow workspace deletion.

Monthly schedules retain an anchor day across short months. PostgreSQL records one issuance per source and UTC occurrence, advances the schedule atomically and retains the source payment terms. The review queue derives reminder eligibility from the due date, owner preference and payment status. The Paddle sandbox adapter verifies signed webhook payloads, re-reads provider state and applies entitlements only to an operator-bound subscription. A workspace can have one billing provider binding.

## Recovery procedure

The Next.js request-error hook emits `fakturas.request_error` in runtime logs with a broad application area and operation type. Use these fields to group failures during preview verification. Investigate sustained increases alongside failed database health checks or release jobs. The hook omits request paths, headers, identity, exception text, and document contents. External log forwarding and paging require separate configuration. The recovery job can be rerun on the development branch using the workflow's manual trigger.

The `recovery` job in the Disposable workspace integration workflow is the repeatable beta restore drill. It uses two successive local Supabase projects on one ephemeral GitHub-hosted runner. The source has two synthetic account identities, separate workspaces, an issued invoice and a private PDF. With writes quiescent, the job takes a PostgreSQL custom-format data dump of application tables, counters, Auth users and identities, and downloads the PDF separately. It starts a fresh project at the same migration revision, restores the database in one transaction, signs in again and uploads the saved bytes through Storage. It compares the workspace export including audit history, checks the exact USD 53.98 invoice total and next invoice number, parses the recovered PDF, checks its SHA-256 and verifies that the second identity cannot see the invoice or download the file. CI retains the result and duration. Dump files and credentials stay on the ephemeral runner.

For customer recovery, use an approved isolated destination and a consistent recovery point for the database and the complete private object inventory. Record the migration revision, object paths, sizes and checksums, snapshot time and last confirmed delivery states. Store the encrypted artifacts and decryption access separately under the approved retention policy. Apply the matching schema, restore account identities and application data, restore the private object bytes and run reconciliation before reconnecting senders or traffic. Confirm handling of existing auth sessions and provider configuration separately. Have the owner record observed recovery time, recovered-through time and approval before any traffic switch. Scheduled encrypted backups, recovery objectives, retention and offsite access ownership require an operational decision before customer launch. [Supabase backup scope](https://supabase.com/docs/guides/platform/backups)
