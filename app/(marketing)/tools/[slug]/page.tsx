import { notFound } from "next/navigation";
import { toolSlugs, isToolSlug } from "@/lib/i18n/invoice-tools";
import { PublicPage, siteMetadata } from "../../site";

type Props = {params: Promise<{slug:string}>};
export const dynamicParams = false;
export function generateStaticParams() { return toolSlugs.map(slug => ({slug})); }
async function route({params}: Props) {
  const {slug} = await params;
  if (!isToolSlug(slug)) notFound();
  return {lang:"en" as const, path:"/tools/" + slug};
}
export async function generateMetadata(props: Props) { return siteMetadata(await route(props)); }
export default async function Tool(props: Props) { return <PublicPage {...await route(props)}/>; }
