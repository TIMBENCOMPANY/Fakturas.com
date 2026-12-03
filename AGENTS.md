# Repository operating guide

Use Node 24 and the pnpm version pinned in package.json. Work on feature branches. Preserve the original implementation on backup/pre-rebuild-2026-11-29. Keep preview credentials isolated from production and secrets out of source control.

Use server-side authenticated Supabase clients for protected requests. Apply tenant policies and explicit database grants to every exposed relation. Test changes that affect tenant boundaries with independent authenticated identities. Keep document values exact through calculation and storage. Track migrations, template changes, provider configuration and release gates in ROADMAP.md.

Run pnpm lint, pnpm typecheck, pnpm test, pnpm build and pnpm e2e before release. Use a disposable Supabase instance for hosted integration tests. Obtain approval before a production deployment, destructive production migration or paid-service activation.

Batch related changes and run those checks locally before pushing the batch. Use ordinary feature branches for development. Git builds are enabled for main and release/* branches for intentional deployments. Open a pull request to run hosted verification on a feature branch.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
