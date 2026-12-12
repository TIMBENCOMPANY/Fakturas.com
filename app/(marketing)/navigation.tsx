import Link from "next/link";
import Image from "next/image";
import {Globe} from "@phosphor-icons/react/dist/ssr/Globe";
import {CaretDown} from "@phosphor-icons/react/dist/ssr/CaretDown";
import {Check} from "@phosphor-icons/react/dist/ssr/Check";
import {List} from "@phosphor-icons/react/dist/ssr/List";
import {X} from "@phosphor-icons/react/dist/ssr/X";
import {ArrowUpRight} from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import {contactEmail} from "@/lib/i18n/public-contact";
import {guide} from "@/lib/i18n/public-guide";
import {launchTerms} from "@/lib/i18n/launch-terms";
import {languages, productPath, publicLanguages, publicPath, type PublicLanguage} from "@/lib/i18n/public-site";
import {NavDisclosure} from "../nav-disclosure";
import {copy} from "./copy";
import {SocialLinks} from "./social-links";

const labels = {
  en: ["About","Menu","Sign in","Create account","Support"],
  fr: ["À propos","Menu","Connexion","Créer un compte","Assistance"],
  es: ["Acerca de","Menú","Iniciar sesión","Crear cuenta","Soporte"],
  ar: ["من نحن","القائمة","تسجيل الدخول","إنشاء حساب","الدعم"],
  de: ["Über uns","Menü","Anmelden","Konto erstellen","Support"],
} as const;
type Props = {lang: PublicLanguage; path: string};

function Brand({lang}: Pick<Props,"lang">) {
  return <Link prefetch={false} className="mk-brand" href={publicPath(lang,"/")} aria-label={copy[lang].a11y[3]}>
    <Image src="/brand/fakturas-mark.png" alt="" width={36} height={36}/><span>FAKTURAS</span>
  </Link>;
}

export function PublicHeader({lang,path}: Props) {
  const c = copy[lang], g = guide[lang];
  const [about,menu,login,register] = labels[lang];
  const sections = [["/tools",c.nav[0]],["/templates",c.nav[1]],["/pricing",c.nav[2]],["/about",about],["/contact",g.contact]];
  const links = sections.map(([href,name]) => <Link key={href} prefetch={false} href={publicPath(lang,href)}
    aria-current={path === href ? "page" : undefined}>{name}</Link>);
  const access = process.env.FAKTURAS_WORKSPACE_LINKS;
  const signInUrl = access === "login" || access === "approved-registration"
    ? `https://app.fakturas.com/login?lang=${lang}` : publicPath(lang,"/account/sign-in");
  const createUrl = access === "approved-registration"
    ? `https://app.fakturas.com/register?lang=${lang}` : publicPath(lang,"/account/create");
  const accounts = <><Link prefetch={false} className="account-entry" href={signInUrl}>{login}</Link>
    <Link prefetch={false} className="account-entry account-register" href={createUrl}>{register}</Link></>;
  return <header className="mk-header"><div className="mk-wrap mk-nav">
    <div className="mk-nav-identity">
      <Brand lang={lang}/>
      <NavDisclosure key={path+lang} className="mk-languages" label={lang.toUpperCase()+" · "+c.nav[5]+" · "+languages[lang]}
        trigger={<><Globe aria-hidden="true" size={18}/><span>{lang.toUpperCase()}</span><CaretDown aria-hidden="true" size={11}/></>}>
        <div>{publicLanguages.map(l => <Link prefetch={false} key={l} href={publicPath(l,path)} hrefLang={l}
          lang={l} dir={l === "ar" ? "rtl":"ltr"} aria-current={l === lang ? "page":undefined}>
          {languages[l]}{l === lang && <Check aria-hidden="true" size={14}/>}</Link>)}</div>
      </NavDisclosure>
    </div>
    <nav className="mk-desktop-links" aria-label={c.a11y[1]}>{links}</nav>
    <div className="mk-account">
      {accounts}
      <NavDisclosure key={lang+path} className="mk-mobile-menu" label={menu}
        trigger={<><List className="nav-open-icon" size={24}/><X className="nav-close-icon" size={22}/></>}>
        <nav aria-label={c.a11y[1]}>{links}<div className="mobile-accounts">{accounts}</div></nav>
      </NavDisclosure>
    </div>
  </div></header>;
}

export function PublicFooter({lang,path}: Props) {
  const c = copy[lang], g = guide[lang];
  const columns = [
    [g.product, [[c.nav[4],productPath(lang,"/generator")],[c.nav[0],publicPath(lang,"/tools")],
      [c.nav[1],publicPath(lang,"/templates")],[c.nav[2],publicPath(lang,"/pricing")]]],
    [g.resources, [[labels[lang][0],publicPath(lang,"/about")],[g.help,publicPath(lang,"/help")],
      [g.faq,publicPath(lang,"/faq")],["GitHub","https://github.com/TIMBENCOMPANY/Fakturas.com"]]],
    [g.legal, [[c.nav[3],publicPath(lang,"/privacy")],[launchTerms[lang].title,publicPath(lang,"/terms")]]],
    [labels[lang][4], [[g.contact,publicPath(lang,"/contact")],[g.status,"https://github.com/TIMBENCOMPANY/fakturas-status/actions"],
      [contactEmail,`mailto:${contactEmail}`]]],
  ] as const;
  return <footer className="mk-footer"><div className="mk-wrap footer-columns">
    <div className="footer-identity"><Brand lang={lang}/><p>{c.hero[0]} {c.hero[1]}</p><SocialLinks lang={lang}/>
      <NavDisclosure className="footer-language" label={c.nav[5]+" · "+languages[lang]}
        trigger={<><Globe size={16}/>{languages[lang]}<CaretDown size={12}/></>}>
        <div>{publicLanguages.map(l => <a key={l} href={publicPath(l,path)} hrefLang={l} lang={l} dir="auto"
          aria-current={l === lang ? "page" : undefined}>{languages[l]}</a>)}</div>
      </NavDisclosure>
    </div>
    {columns.map(([title,items]) => <nav aria-label={title} key={title}><strong>{title}</strong>
      {items.map(([name,href]) => <a key={href} href={href}><bdi>{name}</bdi>
        {href.startsWith("https:") && <ArrowUpRight aria-hidden="true" size={13}/>}</a>)}
    </nav>)}
  </div></footer>;
}
