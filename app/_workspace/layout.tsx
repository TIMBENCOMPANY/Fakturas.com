import { workspaceText } from "@/lib/i18n/workspace";
import { accountText } from "@/lib/i18n/account-entry";
import DocumentShell, { siteMetadata } from "../document-shell";
import Link from "next/link";
import { BrandMark } from "@/lib/documents/brand";
import { WorkspaceNav } from "./workspace-nav";
import { requireWorkspace } from "@/lib/db/server";
import { navigation, workspaceLanguage } from "@/lib/i18n/navigation";
import { signOut } from "../_login/actions";
import "./workspace.css";

export const metadata = {
  ...siteMetadata,
  title: "Workspace",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { workspace, role } = await requireWorkspace();
  const locale = workspaceLanguage(workspace.locale);
  const labels = navigation[locale];
  const sections = accountText[locale].areas;
  const routes = ["", "/invoices", "/quotes", "/clients", "/payments", "/balances", "/settings", "/documents", "/products"];
  const navLabels: string[] = [...sections, labels[1], labels[3]];
  if (role === "owner") {
    routes.push("/admin", "/archive");
    navLabels.push(labels[5], labels[6]);
  }
  const t = workspaceText(locale);
  return (
    <DocumentShell locale={locale}><div lang={locale} className="ws ws-shell" dir={locale === "ar" ? "rtl" : "ltr"}>
      <a className="ws-skip" href="#workspace-content">{t("Skip to workspace content")}</a>
      <header lang={locale}>
        <Link href={locale === "en" ? "/" : "/" + locale} className="ws-brand">
          <BrandMark /> FAKTURAS
        </Link>
        <span>{workspace.name}</span>
        <form action={signOut}>
          <button className="ws-secondary">{labels[7]}</button>
        </form>
      </header>
      <WorkspaceNav label={t("Workspace")} routes={routes} labels={navLabels} locale={locale} />
      <main className="ws-content" id="workspace-content" tabIndex={-1}>{children}</main>
    </div></DocumentShell>
  );
}
