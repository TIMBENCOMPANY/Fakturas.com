"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function WorkspaceNav({
  label,
  routes,
  labels,
  locale,
}: {
  label: string;
  routes: string[];
  labels: readonly string[];
  locale: string;
}) {
  const pathname = usePathname();
  return (
    <nav lang={locale} aria-label={label}>
      <div>
        {routes.map((route, index) => {
          const href = "/workspace" + route;
          const active =
            pathname === href ||
            (route !== "" && pathname.startsWith(href + "/")) ||
            (route === "/documents" && (pathname === "/workspace/schedules" || pathname.startsWith("/workspace/schedules/")));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
            >
              {labels[index]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
