import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  function forward() {
    const headers = new Headers(request.headers);
    headers.delete("x-fakturas-lang");
    const locale = request.nextUrl.searchParams.get("lang");
    if (locale && ["en", "fr", "es", "ar", "de"].includes(locale)) headers.set("x-fakturas-lang", locale);
    return NextResponse.next({ request: { headers } });
  }
  let response = forward();
  if (request.nextUrl.pathname === "/generator") return response;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const db = createServerClient(url, key, {
      cookieOptions: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          for (const c of values) request.cookies.set(c.name, c.value);
          response = forward();
          for (const c of values)
            response.cookies.set(c.name, c.value, c.options);
        },
      },
    });
    await db.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
export const config = {
  matcher: [
    "/generator",
    "/workspace/:path*",
    "/login/:path*",
    "/onboarding/:path*",
    "/api/private/:path*",
  ],
};
