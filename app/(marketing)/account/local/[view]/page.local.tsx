import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { localAccountConfig } from "@/lib/accounts/local-config";
import { accountText } from "@/lib/i18n/account-entry";
import { accountFormText } from "@/lib/i18n/local-accounts";
import { productPath, publicPath, publicLanguages } from "@/lib/i18n/public-site";
import { PublicHeader } from "../../../navigation";
import "../../entry.css";
import "../../../marketing.css";
import "../../../public-shell.css";

export const metadata = { title: "FAKTURAS account", robots: { index: false, follow: false }, referrer: "same-origin" as const };
type Props = { params: Promise<{view: string}>; searchParams: Promise<{lang?: string; error?: string; step?: string}> };
export default async function LocalEntry({ params, searchParams }: Props) {
  const { view } = await params;
  if (!localAccountConfig((await headers()).get("host")) || !["create", "sign-in"].includes(view)) notFound();
  const query = await searchParams;
  const lang = publicLanguages.find(code => code === query.lang) ?? "en";
  const labels = accountText[lang], c = accountFormText[lang];
  const create = view === "create", inbox = create && query.step === "inbox";
  const error = ["fields", "signup", "signin", "link"].find(k => k === query.error) as "fields"|"signup"|"signin"|"link"|undefined;
  return <div className="mk" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
    <PublicHeader lang={lang} path={"/account/"+view}/>
    <main className="mk-wrap mk-account-local">
      <h1>{inbox ? c.inbox : create ? labels.create : labels.signIn}</h1>
      {error && <p role="alert">{c[error]}</p>}
      {inbox ? <p role="status">{c.instructions}</p> :
        <form method="post" action="/account/access">
          <input type="hidden" name="mode" value={view}/><input type="hidden" name="lang" value={lang}/>
          {create && <>
            <label>{c.name}<input name="name" autoComplete="name" required maxLength={120}/></label>
            <label>{c.type}<select name="type"><option value="freelancer">{c.freelancer}</option><option value="business">{c.business}</option></select></label>
          </>}
          <label>{c.email}<input name="email" type="email" dir="ltr" autoComplete="email" maxLength={254} required/></label>
          <label>{c.password}<input type="password" name="password" autoComplete={create ? "new-password" : "current-password"} required minLength={create ? 12 : 1} maxLength={72} aria-describedby={create ? "pw-hint" : undefined}/></label>
          {create && <><small id="pw-hint">{c.hint}</small><label>{c.confirm}<input type="password" name="confirmation" autoComplete="new-password" minLength={12} maxLength={72} required/></label></>}
          <button className="mk-btn">{create ? labels.create : labels.signIn}</button>
        </form>}
      <div className="mk-account-actions">
        <a href={publicPath(lang, create ? "/account/sign-in" : "/account/create")}>{create ? labels.signIn : labels.create}</a>
        <a href={productPath(lang, "/generator")}>{labels.action}</a>
      </div>
    </main>
  </div>;
}
