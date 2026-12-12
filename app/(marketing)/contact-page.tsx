import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { contactFormCopy } from "@/lib/i18n/contact-form";
import { contactCopy, contactEmail } from "@/lib/i18n/public-contact";
import { guide } from "@/lib/i18n/public-guide";
import { publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { ContactFields } from "./contact-fields";
import { SocialLinks } from "./social-links";
import { copy } from "./copy";
import "./contact-editorial.css";

export function ContactPage({ lang }: { lang: PublicLanguage }) {
  const t = contactFormCopy[lang], g = guide[lang];
  const resources = [
    [g.help, publicPath(lang, "/help")], [copy[lang].nav[3], publicPath(lang, "/privacy")],
    [g.status, "https://github.com/TIMBENCOMPANY/fakturas-status/actions"],
  ];
  return <article className="contact-editorial">
    <div className="mk-wrap contact-inner section-page">
      <header className="section-heading"><h1>{g.contact}</h1><p>{t.intro}</p></header>
      <div className="contact-layout">
        <section className="contact-form-panel">
          <h2 id="contact-form-title">{t.formHeading}</h2>
          <p id="contact-delivery">{t.notice} <a href="#contact-address">{t.direct}</a></p>
          <ContactFields lang={lang}/>
        </section>
        <aside className="contact-info" aria-label={g.contact}>
          <section><h2>{t.direct}</h2>
            <a id="contact-address" className="contact-address" href={`mailto:${contactEmail}`}><bdi dir="ltr">{contactEmail}</bdi><ArrowUpRight size={17} aria-hidden="true"/></a>
            <p>{contactCopy[lang].contact}</p>
          </section>
          <section><h2>{contactCopy[lang].social}</h2><SocialLinks lang={lang}/></section>
          <nav className="contact-resources" aria-label={g.resources}><h2>{g.resources}</h2>
            {resources.map(([label,href]) => <a key={href} href={href}>{label}<ArrowUpRight size={15} aria-hidden="true"/></a>)}
          </nav>
        </aside>
      </div>
    </div>
  </article>;
}
