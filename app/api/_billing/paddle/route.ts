import {
  paddleConfig,
  processPaddleWebhook,
  sandboxSubscription,
} from "@/lib/billing/paddle";
import { rawPayload } from "@/lib/billing/payload";
import { billingStore } from "@/lib/billing/store";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const config = paddleConfig(process.env);
    if (!config) return new Response(null, { status: 404 });
    const signature = request.headers.get("paddle-signature");
    if (!signature) return new Response(null, { status: 400 });
    const raw = await rawPayload(request);
    if (!raw) return new Response(null, { status: 413 });
    const status = await processPaddleWebhook(raw, signature, config, {
      ...billingStore(),
      subscription: (id) => sandboxSubscription(id, config.key),
    });
    return new Response(null, { status });
  } catch {
    return new Response(null, { status: 503 });
  }
}
