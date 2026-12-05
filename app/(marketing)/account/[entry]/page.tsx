import { notFound } from "next/navigation";
import { accountPaths, isAccountPath } from "@/lib/i18n/account-entry";
import { PublicPage, siteMetadata } from "../../site";

export const dynamicParams = false;
export function generateStaticParams() {
  return accountPaths.map(path => ({ entry: path.split("/")[2] }));
}
type Props = {params:Promise<{entry:string}>};
async function route({params}:Props) {
  const path = "/account/" + (await params).entry;
  if (!isAccountPath(path)) notFound();
  return { lang:"en" as const, path };
}
export async function generateMetadata(props:Props) { return siteMetadata(await route(props)); }
export default async function Page(props:Props) { return <PublicPage {...await route(props)}/>; }
