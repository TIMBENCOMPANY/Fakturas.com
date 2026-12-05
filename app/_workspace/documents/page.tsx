import { workspaceText } from "@/lib/i18n/workspace";
import { requireWorkspace } from "@/lib/db/server";
import { DocumentCollection, type DocumentFilters } from "../document-collection";
export async function generateMetadata() {
  const {workspace} = await requireWorkspace();
  return {title: workspaceText(workspace.locale)("Documents")};
}

export default function Documents({searchParams}: {searchParams:DocumentFilters}) {
  return <DocumentCollection searchParams={searchParams} collection="documents"/>;
}
