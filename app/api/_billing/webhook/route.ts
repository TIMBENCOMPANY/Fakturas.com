import Stripe from "stripe";
import { rawPayload } from "@/lib/billing/payload";
import { billingStore } from "@/lib/billing/store";
import {
  billingConfig,
  processWebhook,
  type BillingServices,
} from "@/lib/billing/webhook";

export const runtime = "nodejs";
function services(live: boolean): BillingServices {
  const key = process.env.STRIPE_READ_KEY;
  if (!key?.startsWith(live ? "rk_live_" : "rk_test_"))
    throw Error("Billing credentials missing");
  const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 1 });
  return {
    ...billingStore(),
    subscription: (id) => stripe.subscriptions.retrieve(id),
  };
}
export async function POST(request: Request) {
  try {
    const config = billingConfig(process.env);
    if (!config) return new Response(null, { status: 404 });
    const signature = request.headers.get("stripe-signature");
    if (!signature) return new Response(null, { status: 400 });
    const payload = await rawPayload(request);
    if (payload === null) return new Response(null, { status: 413 });
    const status = await processWebhook(
      payload,
      signature,
      config,
      services(config.live),
    );
    return new Response(null, { status });
  } catch {
    return new Response(null, { status: 503 });
  }
}
