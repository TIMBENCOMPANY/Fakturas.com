import { notFound } from "next/navigation";
import { templates } from "@/lib/documents/templates";
import { PublicPage, siteMetadata } from "../../site";
type Props = {params:Promise<{slug:string}>};
export const dynamicParams = false;
export function generateStaticParams() { return templates.map(t=>({slug:t.id})); }
async function route({params}:Props) {
  const {slug} = await params;
  if (!templates.some(t=>t.id === slug)) notFound();
  return {lang:"en" as const,path:"/templates/"+slug};
}
export async function generateMetadata(props:Props) { return siteMetadata(await route(props)); }
export default async function Detail(props:Props) { return <PublicPage {...await route(props)}/>; }
