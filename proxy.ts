import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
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
    "/generator", "/login/:path*", "/onboarding/:path*", "/workspace/:path*",
    "/auth/:path*", "/share/:path*", "/api/:path*", "/admin/:path*", "/dashboard/:path*",
    { source: "/:path*", has: [{ type: "header", key: "next-action" }] },
  ],
};
