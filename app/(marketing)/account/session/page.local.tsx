import { redirect } from "next/navigation";
import { localAccountClient } from "@/lib/accounts/local-client";
import { accountFormText } from "@/lib/i18n/local-accounts";
import { accountText } from "@/lib/i18n/account-entry";
import { productPath, publicLanguages } from "@/lib/i18n/public-site";
import "../entry.css";
import "../../marketing.css";
import "../../public-shell.css";

export const metadata = { title: "FAKTURAS account", robots: { index: false, follow: false }, referrer: "same-origin" as const };
export default async function Session({ searchParams }: { searchParams: Promise<{lang?: string; error?: string}> }) {
  const { client } = await localAccountClient();
  const { data } = await client.auth.getUser();
  if (!data.user?.email_confirmed_at) redirect("/account/sign-in");
  const query = await searchParams;
  const lang = publicLanguages.find(code => code === query.lang) ?? "en";
  const c = accountFormText[lang];
  const name = data.user.user_metadata.display_name;
  return <div className="mk" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
    <main className="mk-wrap mk-account-local">
      <h1>{c.signed}</h1>
      <dl>
        {typeof name === "string" && <><dt>{c.name}</dt><dd>{name}</dd></>}
        <dt>{c.verified}</dt><dd><bdi>{data.user.email}</bdi></dd>
        {["freelancer","business"].includes(data.user.user_metadata.account_type) && <>
          <dt>{c.type}</dt><dd>{data.user.user_metadata.account_type === "business" ? c.business : c.freelancer}</dd>
        </>}
      </dl>
      {query.error === "signout" && <p role="alert">{c.signout}</p>}
      <form action="/account/access" method="post">
        <input type="hidden" name="mode" value="sign-out"/><input type="hidden" name="lang" value={lang}/>
        <button className="mk-btn">{c.logout}</button>
      </form>
      <div className="mk-account-actions"><a href={productPath(lang,"/generator")}>{accountText[lang].action}</a></div>
    </main>
  </div>;
}
