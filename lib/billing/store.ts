import { createClient } from "@supabase/supabase-js";
import type { BillingServices } from "./webhook";

export type BillingStore = Pick<BillingServices, "snapshot" | "apply">;

export function billingStore(): BillingStore {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_BILLING_SECRET_KEY;
  if (!url || !key) throw Error("Billing database configuration missing");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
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
