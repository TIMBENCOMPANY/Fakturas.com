# Local account verification

This disposable profile exercises password registration, verification email, PKCE callback, signed-in profile, sign-out and subsequent password sign-in. The browser test uses a unique synthetic address delivered to the local SMTP inbox. It verifies that a user cannot sign in before confirming their email. The public generator remains accessible to visitors.

## Run on a loopback interface

1. With the Supabase CLI and a supported local runtime installed, run `supabase --workdir tests/accounts start` from the repository root. The profile uses ports 54321, 54322 and 54324. Check that these are available first. Its database is independent of the application's workspace database. Only email/password auth and local mail capture are required.
2. In the Next.js server environment set `FAKTURAS_LOCAL_ACCOUNTS=1`, `FAKTURAS_ACCOUNT_ORIGIN=http://127.0.0.1:4187`, `FAKTURAS_AUTH_URL=http://127.0.0.1:54321` and `FAKTURAS_AUTH_PUBLISHABLE_KEY` to the disposable instance's publishable or anonymous key from `supabase --workdir tests/accounts status`. Keep the values in the process environment. Leave the production and hosted preview provider settings untouched.
3. Run `pnpm exec next dev -H 127.0.0.1 -p 4187`. Open `http://127.0.0.1:4187/account/create`. Search the local inbox at `http://127.0.0.1:54324` for the synthetic address, and open the confirmation link in the signup browser. The verified account page shows its name, email and profile type. Sign out and sign in again with the registered password.
4. With the same environment in the test shell, run `pnpm exec playwright test --config tests/accounts/playwright.config.ts`. Set `FAKTURAS_TEST_MAILBOX` only when Mailpit listens on a different loopback port. The test records an SMTP capture, confirmation link navigation and an authenticated session without printing the link or password.
5. Stop the app and run `supabase --workdir tests/accounts stop`. The local capture demonstrates delivery to the test mail server. External mailbox acceptance, DNS sender verification and delivery reputation require a separately approved mail-provider test.

Both configured origins must be exact HTTP origins on 127.0.0.1. The request Host must match the configured app origin. Vercel deployments disable this profile. Account type and display name are descriptive metadata. Access depends on the provider-confirmed user. Callback and POST routes use a fixed redirect origin, and password submissions require a matching Origin.

The local profile uses the standard Supabase password and PKCE flows. [Password authentication](https://supabase.com/docs/guides/auth/passwords) · [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow) · [Local development](https://supabase.com/docs/guides/local-development/cli/getting-started)
