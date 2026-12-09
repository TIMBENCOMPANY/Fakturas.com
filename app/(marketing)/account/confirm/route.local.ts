import { NextResponse } from "next/server";
import { localAccountClient } from "@/lib/accounts/local-client";

export async function GET(request: Request) {
  const { client, origin } = await localAccountClient();
  const code = new URL(request.url).searchParams.get("code");
  const result = code && code.length <= 1024 ? await client.auth.exchangeCodeForSession(code) : null;
  const ok = !result?.error && Boolean(result?.data.user?.email_confirmed_at);
  if (result?.data.session && !ok) await client.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL(ok ? "/account/session" : "/account/sign-in?error=link", origin), {
    status: 303, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}
