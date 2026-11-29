import { renderPdf } from "@/lib/documents/pdf";
import { hostedPdfAdmission } from "@/lib/documents/pdf-admission";
import type { Draft } from "@/lib/documents/model";

export const runtime = "nodejs";
const maxBytes = 96000;
let localWindow = { count: 0, expires: 0 };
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
  const hosted = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV) ||
    process.env.AUTH_SITE_ORIGIN?.startsWith("https://");
  const denied = hosted ? await hostedPdfAdmission(req) : localAdmission();
  if (denied) return denied;
  return renderResponse(req);
}

function localAdmission() {
  const now = Date.now();
  if (localWindow.expires <= now) localWindow = { count: 0, expires: now + 60000 };
  if (localWindow.count >= 15) return new Response("Try again in a minute", { status: 429 });
  localWindow.count++;
  return null;
}

async function renderResponse(req: Request) {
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
