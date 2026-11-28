import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

export const configured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
export async function serverDb() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            for (const { name, value, options } of values)
              jar.set(name, value, options);
          } catch {
            /* Proxy handles refresh for read-only Server Components. */
          }
        },
      },
    },
  );
}
export const requireUser = cache(async function requireUser() {
  if (!configured()) redirect("/login");
  const db = await serverDb();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");
  return { db, user };
});
export type Role = "owner" | "editor" | "viewer";
export type Workspace = {
  id: string;
  name: string;
  email: string;
  address: string;
  country: string;
  currency: string;
  locale: string;
  tax_bps: number;
  plan: string;
};
export const requireWorkspace = cache(async function requireWorkspace() {
  const { db, user } = await requireUser();
  const { data, error } = await db
    .from("workspace_members")
    .select("workspace_id,role")
    .eq("user_id", user.id)
    .order("workspace_id");
  if (error) throw Error("Unable to load workspace membership.");
  if (!data?.length) redirect("/onboarding");
  const selected = (await cookies()).get("fakturas-workspace")?.value;
  const active = data.find((row) => row.workspace_id === selected) ?? data[0];
  const { data: workspace, error: loadError } = await db
    .from("workspaces")
    .select("id,name,email,address,country,currency,locale,tax_bps,plan")
    .eq("id", active.workspace_id)
    .single();
  if (loadError || !workspace) throw Error("Unable to load business profile.");
  return {
    db,
    user,
    workspace: workspace as Workspace,
    role: active.role as Role,
  };
});
