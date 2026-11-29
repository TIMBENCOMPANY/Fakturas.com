import { isIP } from "node:net";

const unavailable = () => new Response("PDF service temporarily unavailable", {
  status: 503, headers: { "Retry-After": "60", "Cache-Control": "no-store" },
});

export async function hostedPdfAdmission(req: Request): Promise<Response | null> {
  const token = req.headers.get("x-vercel-oidc-token");
  const ip = req.headers.get("x-vercel-forwarded-for")?.trim();
  const database = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !ip || !isIP(ip) || !database || !/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(database)) {
    return unavailable();
  }
  try {
    const result = await fetch(new URL("/functions/v1/pdf-admission", database), {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(7000),
      headers: { Authorization: "Bearer " + token, "x-fakturas-client": ip },
    });
    if (result.status === 204) return null;
    const retry = Number(result.headers.get("Retry-After"));
    if (result.status === 429 && Number.isInteger(retry) && retry >= 1 && retry <= 60) {
      return new Response("Try again later", {
        status: 429, headers: { "Retry-After": String(retry), "Cache-Control": "no-store" },
      });
    }
  } catch {
    return unavailable();
  }
  return unavailable();
}
