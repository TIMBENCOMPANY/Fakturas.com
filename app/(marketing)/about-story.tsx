import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { aboutStory } from "@/lib/i18n/about-story";
import { brandPages } from "@/lib/i18n/brand-pages";
import { guide } from "@/lib/i18n/public-guide";
import { productPath, publicPath, type PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";
import "./about-story.css";

function TextSection({ id, text }: { id: string; text: readonly [string, string] }) {
  return <section id={id} aria-labelledby={id + "-title"}>
    <h2 id={id + "-title"}>{text[0]}</h2><p>{text[1]}</p>
  </section>;
}

export function AboutStory({ lang }: { lang: PublicLanguage }) {
  const story = aboutStory[lang];
  const c = copy[lang];
  const g = guide[lang];
  return <article className="mk-wrap about-story">
    <header className="about-heading"><h1>{g.about}</h1><p>{story.intro}</p></header>
    <section className="about-introduction" id="who-we-are" aria-labelledby="who-we-are-title">
      <div><h2 id="who-we-are-title">{story.who[0]}</h2><p>{story.who[1]}</p></div>
      <figure className="about-concept">
        <picture>
          <source media="(max-width: 640px)" srcSet="/brand/office-concept-640.webp"/>
          <Image src="/brand/office-concept.webp" width={1280} height={720} alt={story.imageDescription} loading="eager" unoptimized/>
        </picture>
        <figcaption>{story.caption}</figcaption>
      </figure>
    </section>
    <div className="about-principles">
      <TextSection id="mission" text={story.mission}/>
      <TextSection id="vision" text={story.vision}/>
    </div>
    <section className="about-offer" id="offer" aria-labelledby="offer-title">
      <h2 id="offer-title">{story.offer[0]}</h2>
      <div><p>{story.offer[1]}</p><div className="about-links">
        <Link prefetch={false} href={publicPath(lang, "/tools")}>{c.nav[0]}</Link>
        <Link prefetch={false} href={publicPath(lang, "/templates/signature")}>{story.example}</Link>
      </div></div>
    </section>
    <section className="about-audience brand-audience" id="audience" aria-labelledby="audience-title">
      <h2 id="audience-title">{story.audience}</h2>
      <div className="about-audience-list">{brandPages[lang].people.map(([name, description]) =>
        <div key={name}><h3>{name}</h3><p>{description}</p></div>
      )}</div>
    </section>
    <div className="about-outlook">
      <TextSection id="global" text={story.global}/>
      <section id="privacy" aria-labelledby="privacy-title">
        <h2 id="privacy-title">{story.privacy[0]}</h2>
        <div><p>{story.privacy[1]}</p><Link prefetch={false} href={publicPath(lang, "/privacy")}>{c.nav[3]}</Link></div>
      </section>
      <TextSection id="future" text={story.future}/>
    </div>
    <footer className="about-closing">
      <h2>{story.cta}</h2>
      <div className="about-actions">
        <Link className="mk-btn" prefetch={false} href={productPath(lang, "/generator")}>{c.hero[3]} <ArrowRight size={16} aria-hidden="true"/></Link>
        <Link prefetch={false} href={publicPath(lang, "/contact")}>{g.contact}</Link>
      </div>
    </footer>
  </article>;
}
