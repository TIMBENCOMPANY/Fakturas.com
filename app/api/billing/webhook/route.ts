import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import {
  billingConfig,
  processWebhook,
  type BillingServices,
} from "@/lib/billing/webhook";

export const runtime = "nodejs";
const limit = 512 * 1024;

async function rawPayload(request: Request) {
  if (Number(request.headers.get("content-length")) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } finally {
    reader.releaseLock();
  }
}

function services(live: boolean): BillingServices {
  const key = process.env.STRIPE_READ_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const dbKey = process.env.SUPABASE_BILLING_SECRET_KEY;
  if (!key?.startsWith(live ? "rk_live_" : "rk_test_") || !url || !dbKey)
    throw Error("Billing credentials missing");
  const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 1 });
  const db = createClient(url, dbKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    subscription: (id) => stripe.subscriptions.retrieve(id),
    async snapshot(input) {
      const { data, error } = await db.rpc("billing_snapshot", input);
      if (error) throw Error("Billing lookup failed");
      return data;
    },
    async apply(input) {
      const { data, error } = await db.rpc("apply_billing_snapshot", input);
      if (error) throw Error("Billing transaction failed");
      return data;
    },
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
