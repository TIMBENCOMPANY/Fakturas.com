import { cookies, headers } from "next/headers";
import { entryLocale } from "@/lib/i18n/entry";
import DocumentShell, { siteMetadata } from "../document-shell";
export const metadata = siteMetadata;
export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = entryLocale((await headers()).get("x-fakturas-lang") ?? (await cookies()).get("fakturas-locale")?.value);
  return <DocumentShell locale={locale}>{children}</DocumentShell>;
}
