import { NextResponse, type NextRequest } from "next/server";
import { localAccountConfig } from "./lib/accounts/local-config";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/account/session" && !request.headers.has("next-action")) {
    const account = localAccountConfig(request.headers.get("host"));
    if (account) {
      let response = NextResponse.next({ request });
      const { createServerClient } = await import("@supabase/ssr");
      const client = createServerClient(account.auth, account.key, {
        cookieOptions: { name: "fakturas-local-account", httpOnly: true, sameSite: "lax", path: "/account", secure: false },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(values) {
            for (const { name, value } of values) request.cookies.set(name, value);
            response = NextResponse.next({ request });
            for (const { name, value, options } of values) response.cookies.set(name, value, options);
          },
        },
      });
      const { data } = await client.auth.getUser();
      if (!data.user?.email_confirmed_at) {
        const login = NextResponse.redirect(new URL("/account/sign-in", account.origin));
        for (const cookie of response.cookies.getAll()) login.cookies.set(cookie);
        response = login;
      }
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
  }
  if (!request.headers.has("next-action") &&
      (path === "/account/access" || path === "/account/confirm" || path.startsWith("/account/local/")) &&
      localAccountConfig(request.headers.get("host"))) {
    return NextResponse.next({ headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
  }
  if (!request.headers.has("next-action") && path === "/generator") {
    const headers = new Headers(request.headers);
    headers.delete("x-fakturas-lang");
    const locale = request.nextUrl.searchParams.get("lang");
    if (locale && ["en", "fr", "es", "ar", "de"].includes(locale)) {
      headers.set("x-fakturas-lang", locale);
    }
    return NextResponse.next({ request: { headers } });
  }
  if (!request.headers.has("next-action") && path === "/api/document-pdf") {
    return NextResponse.next();
  }
  return new NextResponse(null, {
    status: 404,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

export const config = {
  matcher: [
    "/account/session", "/account/access", "/account/confirm", "/account/local/:path*",
    "/generator", "/login/:path*", "/onboarding/:path*", "/workspace/:path*",
    "/auth/:path*", "/share/:path*", "/api/:path*", "/admin/:path*", "/dashboard/:path*",
    { source: "/:path*", has: [{ type: "header", key: "next-action" }] },
  ],
};
