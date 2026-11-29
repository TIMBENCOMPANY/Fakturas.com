# Production configuration and rollback

Production promotion requires owner approval. The development branch targets the protected Vercel Preview and its dedicated Supabase project. The offsite backup owner, alert recipient and supported launch markets are operator decisions recorded before promotion.

## Controlled release decision

The candidate branch is `release/controlled-public-rc1`. At preparation time Vercel reported a verified assignment of `fakturas.com` to the existing project and a ready rollback candidate `dpl_C6t6PGG1YaYyUKpRAmsxHwG2KsdC` on `main` at `1e9a780`. Reconfirm both identifiers at cutover. The legacy application and the new SaaS use different storage models. Rolling back web traffic does not erase invoices issued on the new stack.

The connected Supabase organization lists only the dedicated active beta and an unrelated inactive project. A production destination, independent backup destination and alert contact need owner selection. Use the free launch offer and leave all paid integrations off. Confirm an operating privacy contact, market scope, tax configuration and reviewed localized terms before admitting customers. The reserved future address `contact@fakturas.com` cannot receive launch requests until separately activated.

## Prepare a candidate

1. Pin the tested Git SHA, Node 24 and the pnpm version in package.json. Record the current production deployment ID, domain assignment, environment revision and database migration version. A first launch on the replacement stack also needs a record of the previous site's domain configuration.
2. Prepare a separate Supabase project and place the matching URL and publishable key in the Vercel Production environment. Set `AUTH_SITE_ORIGIN=https://fakturas.com`. Configure that Site URL and its single exact `/auth/confirm` callback in the production Auth settings after approval. Keep Preview bound to its branch hostname and database.
3. Run `node scripts/production-preflight.mjs <approved-production-project-ref>` in a process with the candidate environment injected by the secret manager. The offline check validates configuration shape, destination, public variable names and deferred provider flags. Confirm the publishable key belongs to the same project in the dashboard. Keep the Resend, OpenAI, Paddle and Stripe flags false and omit their keys. The reserved future address is `contact@fakturas.com`.
4. Review the migration plan and backward compatibility. Take a consistent database backup and a separate inventory and copy of the private archive bytes. Validate recovery to an isolated target before moving traffic. [Recovery procedure](ARCHITECTURE.md#recovery-procedure)
5. Require both release workflows on the exact SHA. Build with the approved production settings before promotion. Public variables are compiled into the client. Check the candidate’s authentication callback, tenant access, document issuance, PDF download, public sitemap and private crawler exclusions on the intended destination. [Vercel promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
6. After production provisioning is approved, apply the migrations to the dedicated project and deploy the checked-in `pdf-admission` Edge Function with `supabase functions deploy pdf-admission --project-ref <production-ref>`. Initialize the new quota row once using `insert into private.pdf_render_budget(environment) values ('production')` and verify its binding after any restore. Enable the Vercel workload identity for the approved team and project. Hosted PDF rendering requires a signed workload identity and a decision from the project-wide database quota (15 requests per client, 120 overall per UTC minute). On Preview, run `scripts/check-preview-quota.mjs` with the protected branch entry. After authorized cutover, verify admission for a synthetic production invoice and observe rate-limit and unavailable responses in runtime logs.

The Vercel production build runs the offline preflight automatically using `FAKTURAS_PRODUCTION_PROJECT_REF`. Inject this independently approved identifier in the Production environment. Build a fresh production-targeted artifact after approval because a preview artifact contains its own public database configuration.

From an operator session with read access to Auth configuration, run `node scripts/verify-auth-config.mjs` with the approved production reference and a scoped `SUPABASE_ACCESS_TOKEN`. The check uses a read-only management request. Then verify actual OTP or PKCE delivery to an approved pilot inbox outside the provider project team. Supabase's default sender restricts recipients; an approved Auth delivery path is a launch dependency distinct from Resend invoice delivery. [Supabase Auth email](https://supabase.com/docs/guides/auth/auth-smtp)

Approve the offsite policy, seal a backup and recover it from the independent destination before moving traffic. [Backup custody and recovery](BACKUPS.md)

## Monitor and respond

During the launch window, the assigned operator watches HTTP 5xx responses and groups `fakturas.request_error` events by area and operation in Vercel Runtime Logs. Monitor Auth errors, database health, private Storage failures and restore-job status. Use synthetic documents for smoke checks and omit tokens and customer data from incident records. Compare mobile LCP across locales using the protected-preview script and follow real-user p75 after launch. External paging still requires an approved destination.

The `Controlled release availability` workflow probes the public homepage, localized sitemap, unauthenticated workspace boundary and invalid callback behavior. CI exercises this probe on an isolated local build. After approved cutover and merge to the default branch, set the repository variable `FAKTURAS_RELEASE_MONITOR=enabled`, dispatch a first run and confirm the assigned operator receives GitHub Actions failure notifications. The scheduled probe runs twice hourly and supplements live incident monitoring. Record evidence of the alert reaching its recipient.

Stop rollout on cross-tenant access, incorrect financial totals, or persistent failures in login, issuance or private PDF access. Preserve error timestamps, deployment IDs and aggregate counts. Disable the affected write path or suspend traffic with operator approval when data integrity is at risk.

## Roll back

1. Identify the last known-good deployment and verify that its schema, Auth callback and environment are compatible with the current database. A preview URL is unsuitable as a production rollback target.
2. With approval, select that production deployment in Vercel and perform Instant Rollback. For a first cutover across projects, restore the previously recorded domain assignment through the domain owner. [Vercel rollback procedure](https://vercel.com/docs/instant-rollback)
3. Recheck the homepage, sign-in, workspace access, PDF generation and private-file authorization. Confirm traffic and errors have returned to baseline. A code rollback does not reverse database writes or migrations. For data recovery, restore into a separate project and reconcile writes and archived files before switching. Record the incident, recovery point and follow-up release.
