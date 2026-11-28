import Stripe from "stripe";

type Plan = "free" | "starter" | "pro" | "business";
type BillingEvent = {
  p_live: boolean;
  p_customer: string;
  p_subscription: string;
  p_event: string;
};
type Snapshot = { binding: string; revision: string; duplicate: boolean };
export type BillingServices = {
  snapshot: (event: BillingEvent) => Promise<Snapshot | null>;
  subscription: (
    id: string,
  ) => Promise<
    Pick<
      Stripe.Subscription,
      "id" | "customer" | "livemode" | "status" | "items"
    >
  >;
  apply: (
    input: BillingEvent & {
      p_binding: string;
      p_revision: string;
      p_plan: Plan;
    },
  ) => Promise<string>;
};
export type BillingConfig = {
  live: boolean;
  signingSecret: string;
  prices: Map<string, Plan>;
};

export function billingConfig(
  env: Readonly<Record<string, string | undefined>>,
): BillingConfig | null {
  if (env.STRIPE_BILLING_ENABLED !== "true") return null;
  const mode = env.STRIPE_BILLING_MODE;
  if (mode !== "test" && mode !== "live") throw Error("Billing mode required");
  if (mode === "live" && env.VERCEL_ENV !== "production")
    throw Error("Live billing requires a production deployment");
  const prices = new Map<string, Plan>();
  for (const plan of ["starter", "pro", "business"] as const) {
    const price = env["STRIPE_PRICE_" + plan.toUpperCase()];
    if (!price || !/^price_[A-Za-z0-9]+$/.test(price) || prices.has(price))
      throw Error("Invalid price mapping");
    prices.set(price, plan);
  }
  if (!env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"))
    throw Error("Billing signature configuration missing");
  return {
    live: mode === "live",
    prices,
    signingSecret: env.STRIPE_WEBHOOK_SECRET,
  };
}

const subscribedEvents = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

export async function processWebhook(
  raw: Buffer,
  signature: string,
  config: BillingConfig,
  services: BillingServices,
): Promise<number> {
  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(
      raw,
      signature,
      config.signingSecret,
    );
  } catch {
    return 400;
  }
  if (
    !subscribedEvents.has(event.type) ||
    event.account ||
    event.livemode !== config.live
  )
    return 204;
  const resource = event.data.object as Stripe.Subscription;
  if (
    resource.object !== "subscription" ||
    typeof resource.customer !== "string" ||
    !/^cus_[A-Za-z0-9]+$/.test(resource.customer) ||
    !/^sub_[A-Za-z0-9]+$/.test(resource.id) ||
    !/^evt_[A-Za-z0-9]+$/.test(event.id)
  )
    return 400;
  const input = {
    p_live: event.livemode,
    p_customer: resource.customer,
    p_subscription: resource.id,
    p_event: event.id,
  };
  const snapshot = await services.snapshot(input);
  if (!snapshot || snapshot.duplicate) return 204;

  // Fetch current state after taking the version token, even for old or simultaneous notifications.
  const latest = await services.subscription(resource.id);
  if (
    latest.customer !== input.p_customer ||
    latest.id !== input.p_subscription ||
    latest.livemode !== input.p_live
  )
    return 503;
  const paid = latest.status === "active" || latest.status === "trialing";
  const singleItem = !latest.items.has_more && latest.items.data.length === 1;
  const price = singleItem ? latest.items.data[0].price.id : "";
  const resultingPlan = paid ? (config.prices.get(price) ?? "free") : "free";
  const result = await services.apply({
    ...input,
    p_binding: snapshot.binding,
    p_revision: snapshot.revision,
    p_plan: resultingPlan,
  });
  return ["applied", "unmapped", "duplicate"].includes(result) ? 204 : 503;
}
