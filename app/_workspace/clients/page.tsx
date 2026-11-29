import { workspaceText } from "@/lib/i18n/workspace";
import { requireWorkspace } from "@/lib/db/server";
import Records, { type Query } from "../records";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Clients")};
}

export default async function Clients({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return <Records table="clients" params={await searchParams} />;
}
