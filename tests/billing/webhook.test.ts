import { afterAll, beforeAll, expect, it, vi } from "vitest";
import Stripe from "stripe";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import {
  billingConfig,
  processWebhook,
  type BillingServices,
} from "@/lib/billing/webhook";
import { POST } from "@/app/api/billing/webhook/route";

const env = {
  STRIPE_BILLING_ENABLED: "true",
  STRIPE_BILLING_MODE: "test",
  STRIPE_WEBHOOK_SECRET: "whsec_localOnly",
  STRIPE_PRICE_STARTER: "price_A",
  STRIPE_PRICE_PRO: "price_B",
  STRIPE_PRICE_BUSINESS: "price_C",
};
const config = billingConfig(env)!;
const sub = {
  id: "sub_1",
  object: "subscription",
  customer: "cus_1",
  livemode: false,
  status: "active",
  items: { has_more: false, data: [{ price: { id: "price_B" } }] },
};
function signedEvent(id: string, options: Record<string, unknown> = {}) {
  const raw = JSON.stringify({
    id,
    type: "customer.subscription.updated",
    created: 1000,
    livemode: false,
    data: {
      object: {
        ...sub,
        metadata: { workspace_id: "untrusted", plan: "business" },
      },
    },
    ...options,
  });
  return [
    Buffer.from(raw),
    Stripe.webhooks.generateTestHeaderString({
      payload: raw,
      secret: config.signingSecret,
    }),
  ] as const;
}
const db = new PGlite();
const workspace = crypto.randomUUID();
const other = crypto.randomUUID();
let services: BillingServices;
const fetchSubscription = vi.fn<BillingServices["subscription"]>();
beforeAll(async () => {
  await db.exec(
    "create role service_role bypassrls;create role authenticated;create role anon;create schema private;create table public.workspaces(id uuid primary key,plan text not null);",
  );
  await db.exec(
    await readFile(
      "supabase/migrations/20261128214429_billing_entitlements.sql",
      "utf8",
    ),
  );
  await db.query(
    "insert into public.workspaces values($1,'free'),($2,'free')",
    [workspace, other],
  );
  await db.query(
    "insert into private.stripe_bindings(workspace_id,livemode,customer_id,subscription_id) values($1,false,'cus_1','sub_1')",
    [workspace],
  );
  await db.exec("set role service_role");
  services = {
    subscription: fetchSubscription,
    async snapshot(input) {
      return (
        await db.query<{
          state: Awaited<ReturnType<BillingServices["snapshot"]>>;
        }>("select public.billing_snapshot($1,$2,$3,$4) as state", [
          input.p_live,
          input.p_customer,
          input.p_subscription,
          input.p_event,
        ])
      ).rows[0].state;
    },
    async apply(input) {
      return (
        await db.query<{ result: string }>(
          "select public.apply_billing_snapshot($1,$2,$3,$4,$5,$6,$7) as result",
          [
            input.p_binding,
            input.p_live,
            input.p_customer,
            input.p_subscription,
            input.p_revision,
            input.p_event,
            input.p_plan,
          ],
        )
      ).rows[0].result;
    },
  };
});
afterAll(() => db.close());
it("defaults off and rejects live preview deployment or ambiguous prices", async () => {
  expect(billingConfig({})).toBeNull();
  expect(() =>
    billingConfig({
      ...env,
      STRIPE_BILLING_MODE: "live",
      VERCEL_ENV: "preview",
    }),
  ).toThrow();
  expect(() =>
    billingConfig({ ...env, STRIPE_PRICE_PRO: env.STRIPE_PRICE_STARTER }),
  ).toThrow();
  vi.stubEnv("STRIPE_BILLING_ENABLED", "false");
  try {
    expect(
      (await POST(new Request("https://local.test", { method: "POST" })))
        .status,
    ).toBe(404);
  } finally {
    vi.unstubAllEnvs();
  }
});
it("uses the SDK signature check and ignores irrelevant, wrong-mode and unbound notifications", async () => {
  const args = signedEvent("evt_bad");
  expect(
    await processWebhook(
      Buffer.concat([args[0], Buffer.from(" ")]),
      args[1],
      config,
      services,
    ),
  ).toBe(400);
  for (const override of [
    { type: "invoice.paid" },
    { livemode: true },
    { account: "acct_connected" },
    { data: { object: { ...sub, customer: "cus_other" } } },
  ]) {
    expect(
      await processWebhook(
        ...signedEvent("evt_ignored", override),
        config,
        services,
      ),
    ).toBe(204);
  }
  expect(fetchSubscription).not.toHaveBeenCalled();
});
it("atomically maps the current subscription to the trusted workspace, deduplicates and processes old snapshots safely", async () => {
  fetchSubscription.mockResolvedValue(sub as Stripe.Subscription);
  const delivery = signedEvent("evt_first");
  expect(await processWebhook(...delivery, config, services)).toBe(204);
  expect(await processWebhook(...delivery, config, services)).toBe(204);
  expect(fetchSubscription).toHaveBeenCalledTimes(1);
  expect(
    (
      await db.query("select plan from public.workspaces where id=$1", [
        workspace,
      ])
    ).rows,
  ).toEqual([{ plan: "pro" }]);
  expect(
    (await db.query("select plan from public.workspaces where id=$1", [other]))
      .rows,
  ).toEqual([{ plan: "free" }]);
  const input = {
    p_live: false,
    p_customer: "cus_1",
    p_subscription: "sub_1",
    p_event: "evt_delayed",
  };
  const before = await services.snapshot(input);
  fetchSubscription.mockResolvedValue({
    ...sub,
    status: "canceled",
  } as Stripe.Subscription);
  expect(
    await processWebhook(
      ...signedEvent("evt_deleted", { type: "customer.subscription.deleted" }),
      config,
      services,
    ),
  ).toBe(204);
  expect(
    await services.apply({
      ...input,
      p_binding: before!.binding,
      p_revision: before!.revision,
      p_plan: "business",
    }),
  ).toBe("conflict");
  expect(
    await processWebhook(
      ...signedEvent("evt_delayed", { created: 100 }),
      config,
      services,
    ),
  ).toBe(204);
  expect(
    (
      await db.query("select plan from public.workspaces where id=$1", [
        workspace,
      ])
    ).rows,
  ).toEqual([{ plan: "free" }]);
});
it("prevents authenticated users from reading customer bindings or invoking entitlement functions", async () => {
  await db.exec("reset role;set role authenticated");
  try {
    await expect(
      db.query("select * from private.stripe_bindings"),
    ).rejects.toThrow();
    await expect(
      db.query("select public.billing_snapshot(false,'cus_1','sub_1','evt_x')"),
    ).rejects.toThrow();
    await expect(
      db.query(
        "select public.apply_billing_snapshot($1,false,'cus_1','sub_1',0,'evt_x','business')",
        [workspace],
      ),
    ).rejects.toThrow();
  } finally {
    await db.exec("reset role;set role service_role");
  }
});
