# Architecture

FAKTURAS is a Next.js App Router application backed by Supabase Auth, PostgreSQL and private Storage. Vercel runs the web application and Node PDF routes. Deploy this branch with its own environment and database.

## Original project audit

The source snapshot at 1e9a780 contains a Vite SPA, Express AI endpoint, React authentication screens, dashboard components, two marketing images and client-side jsPDF export. The dashboard synchronizes invoices and clients while also persisting them and payments in localStorage. Several interactions populate synthetic invoices and dashboard metrics. The repository tree contains no database migrations, RLS policy definitions, automated test suite or CI workflow. The source alone cannot establish policies on an existing hosted database. The backup branch preserves the original Git history and assets. Data stored in users’ browsers requires a separate, consent-based import process before any customer migration.

## Lifecycle and trust boundaries

Public visitors can explore templates and render a draft without signing in. Authenticated requests resolve workspace membership from the verified Supabase identity. Browser selections are identifiers. Database policies and role checks grant access. Tenant writes use the caller's session. Keep service-role keys out of application environments.

Issued documents contain seller and client snapshots. A database transaction locks the workspace, checks its plan quota, allocates an invoice or quote number and persists the snapshot. A request UUID makes retries safe. The database recomputes the amount. The editor calculates line values with scaled integers and the PDF renders the same domain model. Report amounts per currency, without estimating exchange rates.

## Integration boundaries

Resend is an operator-enabled server-side delivery provider. Provision and verify a sending domain before enabling delivery. Future payment webhooks must validate the provider signature against the raw body and deduplicate by external event ID. Reconcile paid amounts, currency and workspace invoice ID before recording settlement. A billing webhook can change plan entitlements only after resolving a trusted provider-customer mapping.

Recurring invoices and reminders require a durable job table with a unique occurrence key, a tenant-scoped recipient and a retry policy. The optional OpenAI Responses adapter accepts an explicitly submitted work description. Model output is validated as draft line items for review. Operators must enable the integration and select a model, and each workspace owner must opt in. Database counters cap calls at ten per user and twenty-five per workspace per UTC day. Paid provider calls remain disabled in the preview.

## Backup and recovery

Use the provider's database backup or a consistent encrypted pg_dump and separately copy private Storage objects. Record schema version, object inventory and recovery timestamp together. Keep backups in an access-controlled location outside the deployment. Define retention and recovery objectives with the operator before accepting customer data. Restore into an isolated project, compare per-workspace record counts, verify document sequence continuity, render a sample PDF and check access with two separate test users. Reconcile archived files and delivery state before switching traffic. A Git branch preserves source code only.

## Privacy operations

Restrict customer data in logs. Use audit identifiers and action names for operations, and redact invoice contents, authentication codes, provider keys and share links. Workspace export and deletion are owner operations. Review accounting retention, controller details, processor agreements, regional hosting and backup expiry before enabling deletion for live customers. No certification or jurisdiction-specific legal opinion is asserted.
