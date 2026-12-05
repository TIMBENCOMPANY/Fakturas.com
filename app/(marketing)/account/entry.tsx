import { LockKey } from "@phosphor-icons/react/dist/ssr/LockKey";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { accountText } from "@/lib/i18n/account-entry";
import { guide } from "@/lib/i18n/public-guide";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import "./entry.css";

export function AccountEntry({ lang, path }: { lang: PublicLanguage; path: string }) {
  const c = accountText[lang];
  const create = path === "/account/create";
  return <article className="mk-wrap mk-account-entry">
    <section>
      <LockKey size={30} aria-hidden="true"/>
      <h1>{create ? c.create : c.signIn}</h1>
      <p>{create ? c.createNote : c.signInNote}</p>
      <div className="mk-account-actions">
        <a className="mk-btn" href={productPath(lang,"/generator")}>{c.action}<ArrowRight size={18} aria-hidden="true"/></a>
        <a href={publicPath(lang,"/help")}>{guide[lang].help}</a>
      </div>
    </section>
    <aside><h2>{c.workspace}</h2><ul>{c.areas.map(area => <li key={area}>{area}</li>)}</ul></aside>
  </article>;
}
