import { NextResponse } from "next/server";
import { localAccountConfig } from "@/lib/accounts/local-config";
import { localAccountClient } from "@/lib/accounts/local-client";
import { rawPayload } from "@/lib/billing/payload";
import { publicLanguages, publicPath } from "@/lib/i18n/public-site";

export async function POST(request: Request) {
  const config = localAccountConfig(request.headers.get("host"));
  if (!config) return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== config.origin) return new Response(null, { status: 403 });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded")
    return new Response(null, { status: 415 });
  const raw = await rawPayload(request);
  if (!raw || raw.length > 8192) return new Response(null, { status: 413 });
  const form = new URLSearchParams(raw.toString("utf8"));
  const lang = publicLanguages.find(code => code === form.get("lang")) ?? "en";
  const mode = form.get("mode");
  const back = (path: string) => NextResponse.redirect(new URL(path, config.origin), {
    status: 303, headers: { "Cache-Control": "private, no-store" },
  });
  if (mode !== "create" && mode !== "sign-in" && mode !== "sign-out")
    return new Response(null, { status: 400 });
  const { client } = await localAccountClient();
  if (mode === "sign-out") {
    const { error } = await client.auth.signOut({ scope: "local" });
    return back(error ? "/account/session?error=signout" : publicPath(lang, "/account/sign-in"));
  }
  const entry = publicPath(lang, "/account/" + mode);
  const email = (form.get("email") ?? "").trim();
  const password = form.get("password") ?? "";
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email) || email.length > 254 ||
      !password || Buffer.byteLength(password) > 72) return back(entry + "?error=fields");
  if (mode === "create") {
    const name = (form.get("name") ?? "").trim();
    const type = form.get("type");
    if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name) ||
        !["freelancer", "business"].includes(type ?? "") ||
        password.length < 12 || password !== form.get("confirmation"))
      return back(entry + "?error=fields");
    const { data, error } = await client.auth.signUp({
      email, password,
      options: { data: { display_name: name, account_type: type, locale: lang }, emailRedirectTo: config.origin + "/account/confirm" },
    });
    if (error || data.session) {
      if (data.session) await client.auth.signOut({ scope: "local" });
      return back(entry + "?error=signup");
    }
    return back(entry + "?step=inbox");
  }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user?.email_confirmed_at) {
    if (data.session) await client.auth.signOut({ scope: "local" });
    return back(entry + "?error=signin");
  }
  return back("/account/session?lang=" + lang);
}
