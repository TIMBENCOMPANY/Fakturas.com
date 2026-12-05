import { notFound } from "next/navigation";
import { accountPaths } from "@/lib/i18n/account-entry";
import { publicLanguages, publicPaths, type PublicLanguage } from "@/lib/i18n/public-site";
import { PublicPage, siteMetadata } from "../../(marketing)/site";

export const dynamicParams = false;
const routablePaths = [...publicPaths, ...accountPaths];
export function generateStaticParams() {
  return publicLanguages.filter(lang => lang !== "en").flatMap(locale => routablePaths.map(path => ({locale, sections: path.split("/").filter(Boolean)})));
}

type Props = {params:Promise<{locale:string,sections?:string[]}>};
async function route({params}:Props) {
  const {locale,sections} = await params;
  const path = "/" + (sections ?? []).join("/");
  if (locale === "en" || !publicLanguages.includes(locale as PublicLanguage) || !routablePaths.includes(path)) notFound();
  return {lang:locale as PublicLanguage,path};
}
export async function generateMetadata(props:Props) { return siteMetadata(await route(props)); }
export default async function LocalizedPage(props:Props) { return <PublicPage {...await route(props)}/>; }
