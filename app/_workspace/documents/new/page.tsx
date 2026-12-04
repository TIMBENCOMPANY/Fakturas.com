import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/db/server";
import {
  currencies,
  emptyDraft,
  validateDraft,
  type Currency,
  type Draft,
} from "@/lib/documents/model";
import { documentLanguage, documentText } from "@/lib/documents/language";
import { Editor } from "@/lib/documents/Editor";
import { issueDocument } from "../actions";
import { storeDraft, issueDraft } from "../draft-actions";
import { aiConfigured } from "@/lib/documents/ai";
import { generateSuggestions, toggleAiDrafts } from "./ai-actions";
import "@/lib/documents/document.css";
export const metadata = { title: "Document builder" };

export default async function NewDocument({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; copy?: string; draft?: string; credit?: string }>;
}) {
  const { db, workspace: w, role } = await requireWorkspace();
  const lang = documentLanguage(w.locale);
  const t = documentText(lang);
  if (role === "viewer")
    return <p>{t("Editing permission is required to issue documents.")}</p>;
  const [clients, products] = await Promise.all([
    db
      .from("clients")
      .select("id,name,email,address")
      .eq("workspace_id", w.id)
      .order("name"),
    db
      .from("products")
      .select("id,name,unit_price,currency,tax_bps")
      .eq("workspace_id", w.id)
      .order("name"),
  ]);
  if (clients.error || products.error)
    throw Error("Could not load the workspace catalog.");
  const aiAvailable = aiConfigured();
  const { data: aiPreference } = aiAvailable
    ? await db
        .from("workspaces")
        .select("ai_drafts_enabled")
        .eq("id", w.id)
        .single()
    : { data: null };
  const aiEnabled = aiPreference?.ai_drafts_enabled === true;
  const query = await searchParams;
  let draft = emptyDraft();
  draft.language = lang;
  draft.seller = w.name;
  draft.sellerAddress = w.address;
  draft.currency = Object.hasOwn(currencies, w.currency)
    ? (w.currency as Currency)
    : "USD";
  draft.items[0].vat = String(w.tax_bps / 100);
  if (query.copy) {
    if (!/^[0-9a-f-]{36}$/i.test(query.copy)) notFound();
    const source = await db
      .from("documents")
      .select("number,payload")
      .eq("workspace_id", w.id)
      .eq("id", query.copy)
      .maybeSingle();
    if (source.error) throw Error("Unable to load the source document.");
    if (!source.data) notFound();
    const snapshot = source.data.payload as Draft;
    validateDraft(snapshot);
    draft = { ...snapshot, date: draft.date, due: draft.due };
    if(query.credit==="1"){
      if(snapshot.kind!=="invoice" || snapshot.documentType) notFound();
      draft.documentType="credit-note";
      draft.originalDocumentId=query.copy;
      draft.originalNumber=source.data.number;
    }
  }
  draft.kind = query.kind === "quote" ? "quote" : "invoice";
  const draftId = query.draft || crypto.randomUUID();
  let revision = 0;
  if (query.draft) {
    if (!/^[0-9a-f-]{36}$/i.test(draftId)) notFound();
    const { data, error } = await db
      .from("document_drafts")
      .select("revision,payload")
      .eq("workspace_id", w.id)
      .eq("id", draftId)
      .maybeSingle();
    if (error) throw Error("Unable to load saved draft.");
    if (!data) notFound();
    revision = data.revision;
    draft = data.payload as Draft;
  }
  return (
    <div className="doc-shell" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <Link href="/workspace/documents">{t("Documents")}</Link>
      <h1>
        {t(revision ? draft.kind === "quote" ? "Edit quote" : "Edit invoice" : draft.kind === "quote" ? "New quote" : "New invoice")}
      </h1>
      <p>{t("Issued documents keep a permanent copy of these details.")}</p>
      {aiAvailable && role === "owner" && (
        <form action={toggleAiDrafts} className="doc-actions">
          <input type="hidden" name="enabled" value={String(!aiEnabled)} />
          <button>
            {t(aiEnabled ? "Disable AI drafting for this workspace" : "Enable AI drafting for this workspace")}
          </button>
        </form>
      )}
      <Editor
        language={lang}
        initial={draft}
        clients={clients.data}
        products={products.data}
        save={
          revision ? issueDraft.bind(null, draftId, revision) : issueDocument
        }
        saveDraft={storeDraft.bind(null, draftId, revision)}
        suggest={aiEnabled ? generateSuggestions : undefined}
      />
    </div>
  );
}
