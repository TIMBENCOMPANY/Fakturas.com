import {FacebookLogo} from "@phosphor-icons/react/dist/ssr/FacebookLogo";
import {InstagramLogo} from "@phosphor-icons/react/dist/ssr/InstagramLogo";
import {LinkedinLogo} from "@phosphor-icons/react/dist/ssr/LinkedinLogo";
import {PinterestLogo} from "@phosphor-icons/react/dist/ssr/PinterestLogo";
import {contactCopy, officialProfiles} from "@/lib/i18n/public-contact";
import type {PublicLanguage} from "@/lib/i18n/public-site";

const marks = {Facebook: FacebookLogo, Instagram: InstagramLogo, LinkedIn: LinkedinLogo, Pinterest: PinterestLogo};

export function SocialLinks({lang, labels = false}: {lang: PublicLanguage; labels?: boolean}) {
  return <nav aria-label={contactCopy[lang].social} className="official-socials">
    {officialProfiles.map(({name, url}) => {
      const Icon = marks[name];
      return <a key={url} href={url} rel="me" aria-label={name} title={name}>
        <Icon aria-hidden="true" size={22} weight="regular"/>{labels && <span>{name}</span>}
      </a>;
    })}
  </nav>;
}
