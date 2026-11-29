# Production configuration and rollback

Production promotion requires owner approval. The development branch targets the protected Vercel Preview and its dedicated Supabase project. The offsite backup owner, alert recipient and supported launch markets are operator decisions recorded before promotion.

## Prepare a candidate

1. Pin the tested Git SHA, Node 24 and the pnpm version in package.json. Record the current production deployment ID, domain assignment, environment revision and database migration version. A first launch on the replacement stack also needs a record of the previous site's domain configuration.
2. Prepare a separate Supabase project and place the matching URL and publishable key in the Vercel Production environment. Set `AUTH_SITE_ORIGIN=https://fakturas.com`. Configure that Site URL and its single exact `/auth/confirm` callback in the production Auth settings after approval. Keep Preview bound to its branch hostname and database.
3. Run `node scripts/production-preflight.mjs <approved-production-project-ref>` in a process with the candidate environment injected by the secret manager. The offline check validates configuration shape, destination, public variable names and deferred provider flags. Confirm the publishable key belongs to the same project in the dashboard. Keep the Resend, OpenAI, Paddle and Stripe flags false and omit their keys. The reserved future address is `contact@fakturas.com`.
4. Review the migration plan and backward compatibility. Take a consistent database backup and a separate inventory and copy of the private archive bytes. Validate recovery to an isolated target before moving traffic. [Recovery procedure](ARCHITECTURE.md#recovery-procedure)
5. Require both release workflows on the exact SHA. Build with the approved production settings before promotion. Public variables are compiled into the client. Check the candidate’s authentication callback, tenant access, document issuance, PDF download, public sitemap and private crawler exclusions on the intended destination. [Vercel promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
6. Before opening anonymous PDF rendering to unrestricted traffic, verify a deployment-wide rate limit for `POST /api/document-pdf` in the approved hosting configuration. The application's process-local limiter resets on cold starts. Check that legitimate batches and ordinary shared PDF downloads still work, and that rejected requests do not initiate rendering.

## Monitor and respond

During the launch window, the assigned operator watches HTTP 5xx responses and groups `fakturas.request_error` events by area and operation in Vercel Runtime Logs. Monitor Auth errors, database health, private Storage failures and restore-job status. Use synthetic documents for smoke checks and omit tokens and customer data from incident records. Compare mobile LCP across locales using the protected-preview script and follow real-user p75 after launch. External paging still requires an approved destination.

Stop rollout on cross-tenant access, incorrect financial totals, or persistent failures in login, issuance or private PDF access. Preserve error timestamps, deployment IDs and aggregate counts. Disable the affected write path or suspend traffic with operator approval when data integrity is at risk.

## Roll back

1. Identify the last known-good deployment and verify that its schema, Auth callback and environment are compatible with the current database. A preview URL is unsuitable as a production rollback target.
2. With approval, select that production deployment in Vercel and perform Instant Rollback. For a first cutover across projects, restore the previously recorded domain assignment through the domain owner. [Vercel rollback procedure](https://vercel.com/docs/instant-rollback)
3. Recheck the homepage, sign-in, workspace access, PDF generation and private-file authorization. Confirm traffic and errors have returned to baseline. A code rollback does not reverse database writes or migrations. For data recovery, restore into a separate project and reconcile writes and archived files before switching. Record the incident, recovery point and follow-up release.
