import { createHmac, timingSafeEqual } from "node:crypto";
import type { BillingStore } from "./store";
type PaidPlan = "starter" | "pro" | "business";
type PaddleSubscription = {
  id: string;
  customer_id: string;
  status: string;
  items: { price: { id: string } }[];
};
export type PaddleServices = BillingStore & {
  subscription: (id: string) => Promise<PaddleSubscription>;
};

export function paddleConfig(
  env: Readonly<Record<string, string | undefined>>,
) {
  if (env.PADDLE_BILLING_ENABLED !== "true") return null;
  if (env.PADDLE_BILLING_MODE !== "sandbox" || env.VERCEL_ENV === "production")
    throw Error("Paddle sandbox requires an isolated deployment");
  if (
    !env.PADDLE_READ_KEY?.startsWith("pdl_sdbx_apikey_") ||
    !env.PADDLE_WEBHOOK_SECRET
  )
    throw Error("Paddle sandbox credentials missing");
  const prices = new Map<string, PaidPlan>();
  for (const plan of ["starter", "pro", "business"] as const) {
    const price = env["PADDLE_PRICE_" + plan.toUpperCase()];
    if (!price || !/^pri_[a-z0-9]{26}$/.test(price) || prices.has(price))
      throw Error("Invalid Paddle price mapping");
    prices.set(price, plan);
  }
  return {
    prices,
    secret: env.PADDLE_WEBHOOK_SECRET,
    key: env.PADDLE_READ_KEY,
  };
}

function validSignature(payload: Buffer, header: string, secret: string) {
  const parts = header.split(";").map((value) => value.trim());
  const timestamps = parts
    .filter((part) => part.startsWith("ts="))
    .map((part) => part.slice(3));
  if (
    timestamps.length !== 1 ||
    !/^\d{10}$/.test(timestamps[0]) ||
    Math.abs(Math.floor(Date.now() / 1000) - Number(timestamps[0])) > 5
  )
    return false;
  const digest = createHmac("sha256", secret)
    .update(timestamps[0] + ":")
    .update(payload)
    .digest();
  return parts.some(
    (part) =>
      /^h1=[a-f0-9]{64}$/i.test(part) &&
      timingSafeEqual(digest, Buffer.from(part.slice(3), "hex")),
  );
}
const events = new Set([
  "subscription.created",
  "subscription.activated",
  "subscription.trialing",
  "subscription.updated",
  "subscription.canceled",
  "subscription.paused",
  "subscription.resumed",
  "subscription.past_due",
]);

export async function processPaddleWebhook(
  raw: Buffer,
  signature: string,
  config: NonNullable<ReturnType<typeof paddleConfig>>,
  services: PaddleServices,
) {
  if (!validSignature(raw, signature, config.secret)) return 400;
  let event;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return 400;
  }
  if (
    !event ||
    typeof event.event_type !== "string" ||
    !/^evt_[a-z0-9]{26}$/.test(event.event_id)
  )
    return 400;
  if (!events.has(event.event_type)) return 200;
  const { customer_id: customer, id: subscription } = event.data ?? {};
  if (
    typeof customer !== "string" ||
    !/^ctm_[a-z0-9]{26}$/.test(customer) ||
    typeof subscription !== "string" ||
    !/^sub_[a-z0-9]{26}$/.test(subscription)
  )
    return 400;
  const input = {
    p_live: false,
    p_customer: customer,
    p_subscription: subscription,
    p_event: event.event_id,
  };
  const snapshot = await services.snapshot(input);
  if (!snapshot || snapshot.duplicate) return 200;
  const latest = await services.subscription(subscription);
  if (latest.id !== subscription || latest.customer_id !== customer) return 503;
  const price = latest.items.length === 1 ? latest.items[0].price.id : "";
  const plan =
    latest.status === "active" || latest.status === "trialing"
      ? (config.prices.get(price) ?? "free")
      : "free";
  const result = await services.apply({
    ...input,
    p_binding: snapshot.binding,
    p_revision: snapshot.revision,
    p_plan: plan,
  });
  return ["applied", "unmapped", "duplicate"].includes(result) ? 200 : 503;
}

export async function sandboxSubscription(
  id: string,
  key: string,
): Promise<PaddleSubscription> {
  const response = await fetch(
    "https://sandbox-api.paddle.com/subscriptions/" + encodeURIComponent(id),
    {
      headers: { Authorization: "Bearer " + key, "Paddle-Version": "1" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    },
  );
  if (!response.ok) throw Error("Paddle subscription unavailable");
  const { data } = await response.json();
  if (
    !data ||
    !["active", "trialing", "past_due", "paused", "canceled"].includes(
      data.status,
    ) ||
    !Array.isArray(data.items) ||
    !data.items.every(
      (item: { price?: { id?: unknown } } | null) =>
        item && typeof item.price?.id === "string",
    )
  )
    throw Error("Invalid Paddle response");
  return data;
}
