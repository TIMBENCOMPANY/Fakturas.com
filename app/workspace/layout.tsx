import Link from "next/link";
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
      <header lang={locale}>
        <Link href="/" className="ws-brand">
          FAKTURAS
        </Link>
        <span>{workspace.name}</span>
        <form action={signOut}>
          <button className="ws-secondary">{labels[7]}</button>
        </form>
      </header>
      <nav lang={locale} aria-label="Workspace">
        {routes.map((route, index) => (
          <Link key={route} href={"/workspace" + route}>
            {labels[index]}
          </Link>
        ))}
      </nav>
      <main className="ws-content">{children}</main>
    </div>
  );
}
