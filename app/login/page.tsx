import Link from "next/link";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticationOrigin } from "@/lib/db/origin";
import { configured } from "@/lib/db/server";
import { sendCode, verifyCode } from "./actions";
import "../workspace/workspace.css";
export const metadata = {
  title: "Sign in | FAKTURAS",
  robots: { index: false, follow: false },
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; error?: string }>;
}) {
  const origin = authenticationOrigin();
  // PKCE requires the initiating and returning browser to share a cookie origin.
  if (
    process.env.VERCEL_ENV === "preview" &&
    origin &&
    (await headers()).get("host") !== new URL(origin).host
  ) {
    redirect(origin + "/login");
  }
  const { step, error } = await searchParams;
  const email = (await cookies()).get("fakturas-login-email")?.value;
  const verify = step === "verify" && Boolean(email);
  const messages: Record<string, string> = {
    email: "Enter a valid email address.",
    link: "This link expired or was opened in another browser. Request a new sign-in email.",
    send: "Unable to send a sign-in email. Check the address and try again shortly.",
    expired: "Request a new code to continue.",
    code: "That code is invalid or expired. Try again or request a fresh code.",
  };
  return (
    <main className="ws ws-entry">
      <div className="ws-card">
        <Link className="ws-brand" href="/">
          FAKTURAS
        </Link>
        <h1>{verify ? "Check your inbox" : "Your workspace"}</h1>
        <p>
          {verify
            ? `Open the sign-in link in the same browser, or enter the code from the email sent to ${email}.`
            : "Sign in or create an account with your email address."}
        </p>
        {!configured() ? (
          <p role="status">
            Sign-in will be available once the authentication service is
            connected.
          </p>
        ) : (
          <>
            {error && (
              <p role="alert">{messages[error] ?? "Please try again."}</p>
            )}
            <form action={verify ? verifyCode : sendCode}>
              {verify ? (
                <label>
                  One-time code
                  <input
                    name="token"
                    required
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6,10}"
                    maxLength={10}
                  />
                </label>
              ) : (
                <label>
                  Email address
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={254}
                  />
                </label>
              )}
              <button>{verify ? "Sign in" : "Send sign-in email"}</button>
            </form>
            {verify && <Link href="/login">Request a new email</Link>}
          </>
        )}
        <Link href="/">Back to homepage</Link>
      </div>
    </main>
  );
}
