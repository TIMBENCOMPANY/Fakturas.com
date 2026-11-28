# Stripe subscription entitlements

The webhook synchronizes an existing, operator-verified subscription with one workspace. Checkout, customer creation and subscription changes require separate workflows. Billing starts disabled. Obtain approval before activating a paid service or connecting a production account.

## Sandbox activation

1. Apply the billing migration to the isolated preview database. Configure the Stripe sandbox with one recurring base price for each paid tier. Use distinct prices in the same sandbox account.
2. Verify the workspace owner, customer ID and subscription ID through trusted administrative records. In a privileged database session insert one row into `private.stripe_bindings` with the verified `workspace_id`, `livemode=false`, `customer_id` and `subscription_id`. The workspace, customer and subscription each have a unique binding. Billing identifiers supplied in application forms and Stripe metadata do not participate in the lookup.
3. Register `POST /api/billing/webhook` as an account-level Stripe snapshot webhook for subscription created, updated, deleted, paused and resumed events. Configure a restricted Stripe sandbox key with only subscription read permission. Use the endpoint signing secret from this destination.
4. Set the server-only variables below on the preview deployment and redeploy. Send a test delivery for the mapped subscription and verify the resulting workspace plan, then resend the event and verify a single receipt. Generic CLI fixtures use unrelated customers and are acknowledged without granting an entitlement.

| Variable                                                            | Value                                                                                                                                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `STRIPE_BILLING_ENABLED`                                            | Explicitly set to `true` after approval                                                                                                                                      |
| `STRIPE_BILLING_MODE`                                               | `test` for previews. `live` also requires `VERCEL_ENV=production`                                                                                                            |
| `STRIPE_READ_KEY`                                                   | Restricted key for the selected mode                                                                                                                                         |
| `STRIPE_WEBHOOK_SECRET`                                             | Endpoint-specific signing secret                                                                                                                                             |
| `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_BUSINESS` | Exact recurring price IDs                                                                                                                                                    |
| `SUPABASE_BILLING_SECRET_KEY`                                       | Dedicated server-side Supabase secret for the same project as `NEXT_PUBLIC_SUPABASE_URL`. It carries service-role privileges and must be kept in the deployment secret store |

## Reconciliation and recovery

The handler verifies the raw signed body, skips already processed or unbound events, and reads the current subscription from Stripe. Active and trialing subscriptions with exactly one recognized base price grant that tier. Other statuses and price configurations yield Free. A subscription configured to cancel at period end retains its tier while Stripe reports it active. These rules affect future document issuance while preserving existing invoices.

A transaction compares the binding revision, updates the workspace plan, records the event ID and advances the revision. A simultaneous update, Stripe outage or database error returns HTTP 503 so Stripe retries. Fetching current state again on retry handles out-of-order events and updates within the same second. Receipt rows contain identifiers and the resulting plan. Workspace deletion cascades through the binding and receipts.

For a missed update, resend an unprocessed relevant event after restoring service. When an operator changes a binding or price configuration, a fresh event or explicit reconciliation is needed. If a subscription is replaced, verify the new customer and subscription, downgrade the workspace to Free and replace the binding in a single privileged transaction, then resend a relevant event from the replacement subscription. A signed unbound event returns HTTP 204 and can be manually resent after binding.

To pause synchronization, set `STRIPE_BILLING_ENABLED=false` and redeploy. Existing workspace plans persist. Before re-enabling, reconcile changes received while the endpoint was disabled. Keep preview and production databases, restricted keys, signing secrets and price IDs separate.

Provider references cover payload signature verification, duplicate deliveries and subscription lifecycle events. [Stripe webhooks](https://docs.stripe.com/webhooks) · [Subscription webhooks](https://docs.stripe.com/billing/subscriptions/webhooks)
