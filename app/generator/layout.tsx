import { headers } from "next/headers";
import DocumentShell, { siteMetadata } from "../document-shell";
import { entryLocale } from "@/lib/i18n/entry";
export const metadata = siteMetadata;
export default async function Layout({ children }: { children: React.ReactNode }) {
  return <DocumentShell publicTools locale={entryLocale((await headers()).get("x-fakturas-lang"))}>{children}</DocumentShell>;
}
