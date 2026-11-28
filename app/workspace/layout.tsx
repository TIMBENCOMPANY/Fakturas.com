import Link from "next/link";
import { BrandMark } from "@/lib/documents/brand";
import { WorkspaceNav } from "./workspace-nav";
import { requireWorkspace } from "@/lib/db/server";
import { navigation, workspaceLanguage } from "@/lib/i18n/navigation";
import { signOut } from "../login/actions";
import "./workspace.css";

export const metadata = {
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
  const routes = ["", "/documents", "/clients", "/products", "/settings"];
  if (role === "owner") routes.push("/admin", "/archive");
  return (
    <div className="ws ws-shell" dir={locale === "ar" ? "rtl" : "ltr"}>
      <a className="ws-skip" href="#workspace-content">Skip to workspace content</a>
      <header lang={locale}>
        <Link href="/" className="ws-brand">
          <BrandMark /> FAKTURAS
        </Link>
        <span>{workspace.name}</span>
        <form action={signOut}>
          <button className="ws-secondary">{labels[7]}</button>
        </form>
      </header>
      <WorkspaceNav routes={routes} labels={labels} locale={locale} />
      <main className="ws-content" id="workspace-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
