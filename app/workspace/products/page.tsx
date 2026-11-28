import { workspaceText } from "@/lib/i18n/workspace";
import { requireWorkspace } from "@/lib/db/server";
import Records, { type Query } from "../records";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Products and services")};
}

export default async function Products({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return <Records table="products" params={await searchParams} />;
}
