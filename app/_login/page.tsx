import Link from "next/link";
import { launchTerms } from "@/lib/i18n/launch-terms";
import { publicPath } from "@/lib/i18n/public-site";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticationOrigin } from "@/lib/db/origin";
import { configured } from "@/lib/db/server";
import { entryLocale, entryText, languageNames } from "@/lib/i18n/entry";
import { BrandMark } from "@/lib/documents/brand";
import { sendCode, verifyCode } from "./actions";
import "../_workspace/workspace.css";

type Search = Promise<{ step?: string; error?: string; lang?: string }>;
async function language(lang?: string) {
  return entryLocale(lang ?? (await cookies()).get("fakturas-locale")?.value);
}
export async function generateMetadata({ searchParams }: { searchParams: Search }) {
  const locale = await language((await searchParams).lang);
  return { title: entryText(locale)("signIn"), robots: { index: false, follow: false } };
}
export default async function Login({ searchParams }: { searchParams: Search }) {
  const { step, error, lang } = await searchParams;
  const locale = await language(lang);
  const t = entryText(locale);
  const home = locale === "en" ? "/" : "/" + locale;
  const login = locale === "en" ? "/login" : "/login?lang=" + locale;
  const origin = authenticationOrigin();
  if (process.env.VERCEL_ENV === "preview" && origin && (await headers()).get("host") !== new URL(origin).host)
    redirect(origin + login);
  const email = (await cookies()).get("fakturas-login-email")?.value;
  const verify = step === "verify" && Boolean(email);
  const messages: Record<string, string> = {
    email: t("emailError"), link: t("linkError"), send: t("sendError"),
    expired: t("codeError"), code: t("codeError"),
  };
  return (
    <main className="ws ws-entry" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="ws-card">
        <Link className="ws-brand" href={home}><BrandMark /> FAKTURAS</Link>
        <h1>{verify ? t("inbox") : t("workspace")}</h1>
        <p>{verify ? <>{t("verify")} <bdi>{email}</bdi></> : t("intro")}</p>
        {!configured() ? <p role="status">{t("offline")}</p> : (
          <>
            {error && <p role="alert">{Object.hasOwn(messages, error) ? messages[error] : t("retry")}</p>}
            <form action={verify ? verifyCode : sendCode}>
              <input type="hidden" name="lang" value={locale} />
              {verify ? <label>{t("token")}
                <input name="token" required dir="ltr" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} />
              </label> : <label>{t("address")}
                <input name="email" type="email" required dir="ltr" autoComplete="email" maxLength={254} />
              </label>}
              <button>{verify ? t("signIn") : t("send")}</button>
            </form>
            {verify && <Link href={login}>{t("resend")}</Link>}
          </>
        )}
        <Link href={home}>{t("home")}</Link>
        <p><Link href={publicPath(locale,"/terms")}>{launchTerms[locale].title}</Link>
          {" · "}<Link href={publicPath(locale,"/privacy")}>{launchTerms[locale].privacy}</Link></p>
        <nav className="entry-languages" aria-label={t("language")}>
          {Object.entries(languageNames).map(([code, name]) => (
            <a key={code} href={"/login?lang=" + code + (verify ? "&step=verify" : "")}
              hrefLang={code} lang={code} aria-current={locale === code ? "true" : undefined}>{name}</a>
          ))}
        </nav>
      </div>
    </main>
  );
}
