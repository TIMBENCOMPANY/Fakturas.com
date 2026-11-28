import { renderPdf } from "@/lib/documents/pdf";
import type { Draft } from "@/lib/documents/model";

export const runtime = "nodejs";
const maxBytes = 96000;
const bursts = new Map<string, { count: number; expires: number }>();
function hasSameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return (
      ["http:", "https:"].includes(parsed.protocol) &&
      parsed.origin === origin &&
      parsed.host === host.toLowerCase()
    );
  } catch {
    return false;
  }
}
export async function POST(req: Request) {
  if (!hasSameOrigin(req))
    return new Response("Invalid origin", { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response("Expected JSON", { status: 415 });
  const key =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
  const now = Date.now();
  if (bursts.size >= 1000)
    for (const [ip, b] of bursts) if (b.expires <= now) bursts.delete(ip);
  if (!bursts.has(key) && bursts.size >= 10000)
    return new Response("Try again later", { status: 429 });
  const b = bursts.get(key);
  if (b && b.expires > now) {
    if (b.count >= 15)
      return new Response("Try again in a minute", { status: 429 });
    b.count++;
  } else bursts.set(key, { count: 1, expires: now + 60000 });
  const reader = req.body?.getReader();
  if (!reader) return new Response("Missing draft", { status: 400 });
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      return new Response("Document too large", { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const draft = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Draft;
    const pdf = await renderPdf(draft);
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=draft.pdf",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return new Response("Check your document details and try again.", {
      status: 422,
    });
  }
}
