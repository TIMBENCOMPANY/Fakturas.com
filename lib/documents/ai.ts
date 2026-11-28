import { env } from "node:process";
import { calculate, emptyItem, type Currency, type Item } from "./model";

// Server entry points own this module. API credentials and provider calls stay on the server.
export function aiConfigured() {
  return (
    env.OPENAI_DRAFTS_ENABLED === "true" &&
    !!env.OPENAI_API_KEY &&
    !!env.OPENAI_DRAFT_MODEL
  );
}
const fields = ["description", "quantity", "price"];
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: fields,
        properties: {
          description: { type: "string" },
          quantity: { type: "string" },
          price: { type: "string" },
        },
      },
    },
  },
};
export async function suggestItems(prompt: string, currency: Currency): Promise<Item[]> {
  if (!aiConfigured()) throw Error("AI drafting unavailable.");
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: "Bearer " + env.OPENAI_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.OPENAI_DRAFT_MODEL,
      store: false,
      max_output_tokens: 2000,
      instructions:
        "Extract up to eight invoice line items from the user's work description. Use its language. Return plain descriptions and decimal strings. Copy only explicit prices and quantities. For an unspecified price use 0 and for an unspecified quantity use 1. Omit taxes and discounts. If no billable work is described, return an empty list.",
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "invoice_suggestions",
          strict: true,
          schema,
        },
      },
    }),
  });
  if (!res.ok) throw Error("Provider unavailable.");
  const result = await res.json();
  if (result.status !== "completed" || !Array.isArray(result.output))
    throw Error("Draft incomplete.");
  type Content = { type?: string; text?: string };
  const parts: Content[] = result.output
    .filter((entry: { type?: string }) => entry.type === "message")
    .flatMap((entry: { content: Content[] }) => entry.content);
  const output = parts.find((p) => p.type === "output_text");
  if (
    parts.some((p) => p.type === "refusal") ||
    typeof output?.text !== "string"
  )
    throw Error("Draft unavailable.");
  const parsed = JSON.parse(output.text);
  if (
    !Array.isArray(parsed.items) ||
    parsed.items.length > 8 ||
    !parsed.items.length
  )
    throw Error("No usable items.");
  const items = parsed.items.map((i: Record<string, unknown>) => {
    if (
      !i ||
      Object.keys(i).some((k) => !fields.includes(k)) ||
      typeof i.description !== "string" ||
      !i.description.trim() ||
      i.description.length > 200 ||
      /[\u0000-\u001f\u007f]/.test(i.description) ||
      typeof i.quantity !== "string" ||
      typeof i.price !== "string"
    )
      throw Error("Invalid suggestion.");
    return {
      ...emptyItem(),
      description: i.description.trim(),
      quantity: i.quantity,
      price: i.price,
    };
  });
  calculate(items, currency);
  return items;
}
