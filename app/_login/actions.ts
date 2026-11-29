"use server";
import { authenticationOrigin } from "@/lib/db/origin";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { configured, serverDb } from "@/lib/db/server";
const pending = "fakturas-login-email";
async function rememberLanguage(form: FormData) {
  const value = form.get("lang");
  if (typeof value === "string" && ["en", "fr", "es", "ar", "de"].includes(value))
    (await cookies()).set("fakturas-locale", value, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 31536000,
    });
}
export async function sendCode(form: FormData) {
  await rememberLanguage(form);
  const email = String(form.get("email") ?? "").trim();
  if (
    !configured() ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
    redirect("/login?error=email");
  const db = await serverDb();
  const origin = authenticationOrigin();
  const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: origin ? origin + "/auth/confirm" : undefined } });
  if (error) redirect("/login?error=send");
  (await cookies()).set(pending, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/login",
  });
  redirect("/login?step=verify");
}
export async function verifyCode(form: FormData) {
  await rememberLanguage(form);
  const email = (await cookies()).get(pending)?.value;
  const token = String(form.get("token") ?? "").trim();
  if (!configured() || !email) redirect("/login?error=expired");
  if (!/^\d{6,10}$/.test(token)) redirect("/login?step=verify&error=code");
  const db = await serverDb();
  if ((await db.auth.verifyOtp({ email, token, type: "email" })).error)
    redirect("/login?step=verify&error=code");
  (await cookies()).set(pending, "", { path: "/login", maxAge: 0 });
  redirect("/workspace");
}
export async function signOut() {
  const db = await serverDb();
  if ((await db.auth.signOut({ scope: "local" })).error)
    throw Error("Unable to sign out. Try again.");
  redirect("/login");
}

