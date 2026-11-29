import { afterAll, beforeAll, expect, it, vi } from "vitest";
import Stripe from "stripe";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { createHmac } from "node:crypto";
import {
  paddleConfig,
  processPaddleWebhook,
  sandboxSubscription,
} from "@/lib/billing/paddle";
import { POST as paddlePost } from "@/app/api/_billing/paddle/route";
import {
  billingConfig,
  processWebhook,
  type BillingServices,
} from "@/lib/billing/webhook";
import { POST } from "@/app/api/_billing/webhook/route";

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
  const migrations = await readdir("supabase/migrations");
  const stripeMigration = migrations.find((name) =>
    name.endsWith("_billing_entitlements.sql"),
  );
  await db.exec(
    await readFile("supabase/migrations/" + stripeMigration, "utf8"),
  );
  await db.query(
    "insert into public.workspaces values($1,'free'),($2,'free')",
    [workspace, other],
  );
  await db.query(
    "insert into private.stripe_bindings(workspace_id,livemode,customer_id,subscription_id) values($1,false,'cus_1','sub_1')",
    [workspace],
  );
  const migration = migrations.find((name) =>
    name.endsWith("_paddle_billing.sql"),
  );
  await db.exec(await readFile("supabase/migrations/" + migration, "utf8"));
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
const paddleId = (prefix: string, tail: string) =>
  prefix + "_" + tail.padStart(26, "0");
const paddleEnv = {
  PADDLE_BILLING_ENABLED: "true",
  PADDLE_BILLING_MODE: "sandbox",
  PADDLE_READ_KEY: "pdl_sdbx_apikey_test",
  PADDLE_WEBHOOK_SECRET: "synthetic-test-secret",
  PADDLE_PRICE_STARTER: paddleId("pri", "1"),
  PADDLE_PRICE_PRO: paddleId("pri", "2"),
  PADDLE_PRICE_BUSINESS: paddleId("pri", "3"),
};
const paddle = paddleConfig(paddleEnv)!;
const paddleSub = {
  id: paddleId("sub", "1"),
  customer_id: paddleId("ctm", "1"),
  status: "active",
  items: [{ price: { id: paddleEnv.PADDLE_PRICE_STARTER } }],
};
function paddleEvent(
  tail: string,
  ts = Math.floor(Date.now() / 1000),
  data: Record<string, unknown> = paddleSub,
) {
  const raw = Buffer.from(
    JSON.stringify({
      event_id: paddleId("evt", tail),
      event_type: "subscription.updated",
      data,
    }),
  );
  const h1 = createHmac("sha256", paddle.secret)
    .update(ts + ":")
    .update(raw)
    .digest("hex");
  return [raw, "ts=" + ts + ";h1=" + h1] as const;
}
it("keeps Paddle disabled by default, rejects live configuration and verifies bounded, fresh signatures", async () => {
  expect(paddleConfig({})).toBeNull();
  expect(() =>
    paddleConfig({ ...paddleEnv, PADDLE_BILLING_MODE: "live" }),
  ).toThrow();
  expect(() =>
    paddleConfig({ ...paddleEnv, VERCEL_ENV: "production" }),
  ).toThrow();
  vi.stubEnv("PADDLE_BILLING_ENABLED", "false");
  try {
    expect(
      (
        await paddlePost(
          new Request("https://example.test", { method: "POST" }),
        )
      ).status,
    ).toBe(404);
  } finally {
    vi.unstubAllEnvs();
  }
  const provider = {
    ...services,
    subscription: vi.fn().mockResolvedValue(paddleSub),
  };
  const [payload, signature] = paddleEvent("1");
  expect(
    await processPaddleWebhook(
      Buffer.concat([payload, Buffer.from(" ")]),
      signature,
      paddle,
      provider,
    ),
  ).toBe(400);
  expect(
    await processPaddleWebhook(
      ...paddleEvent("1", Math.floor(Date.now() / 1000) - 15),
      paddle,
      provider,
    ),
  ).toBe(400);
  expect(
    await processPaddleWebhook(
      ...paddleEvent("2", undefined, { ...paddleSub, customer_id: "cus_1" }),
      paddle,
      provider,
    ),
  ).toBe(400);
  expect(provider.subscription).not.toHaveBeenCalled();
});
it("binds only one provider per workspace and reconciles duplicates, delayed events and failed reads", async () => {
  await db.exec("reset role");
  const provision =
    "insert into private.billing_bindings(workspace_id,provider,livemode,customer_id,subscription_id) values($1,'paddle',false,$2,$3)";
  await expect(
    db.query(provision, [workspace, paddleSub.customer_id, paddleSub.id]),
  ).rejects.toThrow();
  await db.query(provision, [other, paddleSub.customer_id, paddleSub.id]);
  await expect(
    db.query(
      "insert into private.stripe_bindings(workspace_id,livemode,customer_id,subscription_id) values($1,false,'cus_2','sub_2')",
      [other],
    ),
  ).rejects.toThrow();
  await db.exec("set role service_role");
  const subscription = vi.fn().mockResolvedValue(paddleSub);
  const provider = { ...services, subscription };
  subscription.mockRejectedValueOnce(Error("temporarily unavailable"));
  await expect(
    processPaddleWebhook(...paddleEvent("2"), paddle, provider),
  ).rejects.toThrow();
  expect(
    await processPaddleWebhook(...paddleEvent("2"), paddle, provider),
  ).toBe(200);
  expect(
    await processPaddleWebhook(...paddleEvent("2"), paddle, provider),
  ).toBe(200);
  expect(subscription).toHaveBeenCalledTimes(2);
  const plan = async () =>
    (
      await db.query<{ plan: string }>(
        "select plan from public.workspaces where id=$1",
        [other],
      )
    ).rows[0].plan;
  expect(await plan()).toBe("starter");
  subscription.mockResolvedValue({ ...paddleSub, status: "canceled" });
  expect(
    await processPaddleWebhook(...paddleEvent("3"), paddle, provider),
  ).toBe(200);
  expect(await plan()).toBe("free");
});
it("retrieves current state only from the Paddle sandbox and retries invalid provider responses", async () => {
  const lookup = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ data: paddleSub }))
    .mockResolvedValueOnce(
      Response.json({ data: { ...paddleSub, items: null } }),
    );
  vi.stubGlobal("fetch", lookup);
  try {
    expect(await sandboxSubscription(paddleSub.id, paddle.key)).toEqual(
      paddleSub,
    );
    expect(lookup.mock.calls[0][0]).toBe(
      "https://sandbox-api.paddle.com/subscriptions/" + paddleSub.id,
    );
    await expect(
      sandboxSubscription(paddleSub.id, paddle.key),
    ).rejects.toThrow();
  } finally {
    vi.unstubAllGlobals();
  }
});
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
