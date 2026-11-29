# Public-tools soft launch

The candidate branch is `release/public-tools-only`. Prepare and test on protected Preview. The owner must separately authorize any production change, spend or traffic switch. The legacy authenticated SaaS release has its own [runbook](https://github.com/TIMBENCOMPANY/Fakturas.com/blob/7040387/RELEASE.md).

## Before public traffic

1. Record the candidate SHA, green Verify job, protected deployment URL and hosted PDF quota result. Run `scripts/check-preview-quota.mjs` for all 12 layouts across five languages, private-route rejection and a bounded per-client 429. Keep protected entry links in the operator session.
2. Confirm a Vercel plan eligible for this commercial product, the billing owner and spending thresholds. Confirm a dedicated empty Supabase production quota project, its region and its provider quote. Keep Preview on its existing project. Disable Auth signup on the quota project and verify that it contains zero users or storage buckets. Use a production project only after owner approval.
3. From the repository root and an approved operator session, connect psql to the empty target and execute `scripts/tools-quota.sql` using `psql -X --file scripts/tools-quota.sql`. Supply the target connection through the secret manager. The script refuses projects with existing application relations, users or buckets. Deploy `supabase functions deploy pdf-admission --project-ref <production-ref>` using the checked-in function configuration and verify the Vercel team/project workload identity binding.
4. Set server-only `FAKTURAS_PRODUCTION_PROJECT_REF` for the approved destination. Omit public Supabase credentials and delivery, AI and billing keys. Keep provider flags absent or false. Run `node scripts/production-preflight.mjs <production-ref>` against the production-scoped environment. Build the pinned SHA with those settings.
5. Supply the operator’s legal identity and monitored rights-request channel, verify hosting regions and log retention, and approve the localized privacy notice and terms for the intended markets. The tools require visitors to select rates and meet local invoice format requirements. Reserve `contact@fakturas.com` for future activation.
6. Assign an operator for incidents and rollback. Record the currently serving production deployment ID and domain assignment. Confirm access to the prior artifact and retain the current environment configuration securely. Schedule the release window and obtain explicit traffic approval.
7. At approved cutover, verify the signed PDF workload against the production-bound quota, an anonymous PDF download, expected 429 behavior, localized sitemap and private route 404s. Verify the public domain’s indexability and the preview’s noindex header. If the availability workflow is on the default branch, set `FAKTURAS_RELEASE_MONITOR=enabled`, dispatch a run and confirm the operator receives a test notification. The twice-hourly probe checks HTML, sitemap, workspace and callback rejection. The operator separately monitors PDF 429/503 and runtime failures.

## Cost decisions

| Item | Budget to approve |
| --- | --- |
| Vercel hosting | Hobby is for personal, noncommercial use. Pro starts at USD 20/month including one deploying seat, plus potential usage charges. Confirm the existing team's plan to determine incremental cost. [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) · [Pro pricing](https://vercel.com/docs/plans/pro-plan) |
| Supabase quota project | Free lists USD 0/month with a two-active-project limit and possible pausing after one inactive week. Pro starts at USD 25/month with the first project included and additional projects from USD 10/month. Confirm the organization’s available slot, budget and tolerance for PDF unavailability before provisioning. [Supabase pricing](https://supabase.com/pricing) |
| Email, AI and billing | USD 0 in activation costs for this launch. Resend, OpenAI and paid billing stay disabled. |
| Operations | Existing domain renewal, legal review, usage above included allowances and any separately chosen alerting depend on owner contracts. Obtain actual quotes before committing spend. |

## Rollback

On incorrect monetary results, exposed private routes or persistent PDF failures, pause promotion. After an approved cutover, restore the previously recorded production deployment or domain assignment with operator approval. Check public routes, the sitemap and known behavior of the restored deployment. Preserve sanitized timestamps and deployment IDs. The tools candidate performs no invoice writes to reconcile. Use the source and schema recovery steps if the quota backend requires replacement. [Vercel rollback](https://vercel.com/docs/instant-rollback) · [Recovery](ARCHITECTURE.md#recovery)
