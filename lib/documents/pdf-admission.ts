import { isIP } from "node:net";

const unavailable = () => new Response("PDF service temporarily unavailable", {
  status: 503, headers: { "Retry-After": "60", "Cache-Control": "no-store" },
});

export async function hostedPdfAdmission(req: Request): Promise<Response | null> {
  const token = req.headers.get("x-vercel-oidc-token");
  const ip = req.headers.get("x-vercel-forwarded-for")?.trim();
  const beta = "kpakzksduzbqkykhcwyu";
  const preview = process.env.VERCEL_ENV === "preview";
  const ref = preview ? beta : process.env.FAKTURAS_PRODUCTION_PROJECT_REF;
  if (!token || !ip || !isIP(ip) || !ref || !/^[a-z0-9]{20}$/.test(ref) ||
      (!preview && (process.env.VERCEL_ENV !== "production" || ref === beta))) {
    return unavailable();
  }
  try {
    const result = await fetch(new URL("https://" + ref + ".supabase.co/functions/v1/pdf-admission"), {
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
