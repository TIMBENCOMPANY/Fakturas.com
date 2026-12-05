import { requireWorkspace } from "@/lib/db/server";
import { workspaceLanguage } from "@/lib/i18n/navigation";
import { accountText } from "@/lib/i18n/account-entry";
import { BalanceSummary, type Summary } from "../balance-summary";
export default async function Balances() {
  const {db,workspace} = await requireWorkspace();
  const {data,error} = await db.rpc("workspace_revenue",{w:workspace.id});
  if (error) throw Error("Unable to load balances.");
  return <><h1>{accountText[workspaceLanguage(workspace.locale)].areas[5]}</h1><BalanceSummary locale={workspace.locale} rows={(data ?? []) as Summary[]}/></>;
}
