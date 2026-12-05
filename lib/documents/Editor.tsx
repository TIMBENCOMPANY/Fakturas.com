"use client";
import { useState, useRef, type FormEvent } from "react";
import {countPublicEvent} from "@/lib/analytics/client";
import { useRouter } from "next/navigation";
import {
  emptyItem,
  validateDraft,
  type Draft,
  type Item,
} from "./model";
import { templateFor, templates } from "./templates";
import { documentDecimal, documentLanguage, documentText, languageNames, type DocumentLanguage } from "./language";
import { Preview } from "./Preview";
import { CurrencyOptions } from "./currency-options";
import { AiPanel, type Suggest } from "./ai-panel";
import { Appearance, DeviceDraft } from "./editor-tools";
import { editorLabels } from "./editor-labels";
import { documentTitle, displaysDueDate } from "./document-style";
import "./editor-tools.css";
type Client = {
  id: string;
  name: string;
  email: string | null;
  address: string | null;
};
type Product = {
  id: string;
  name: string;
  unit_price: number | string;
  currency: string;
  tax_bps: number;
};
type Props = {
  showPageHeading?: boolean;
  initial: Draft;
  language?: DocumentLanguage;
  clients?: Client[];
  products?: Product[];
  suggest?: Suggest;
  saveDraft?: (d: Draft) => Promise<{error?: string}>;
  save?: (
    d: Draft,
    request: string,
  ) => Promise<{ id?: string; error?: string }>;
};
export function Editor({
  initial,
  language = "en",
  clients = [],
  products = [],
  save,
  suggest,
  saveDraft,
  showPageHeading = false,
}: Props) {
  const [history, setHistory] = useState({past:[] as Draft[],current:initial,future:[] as Draft[]}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [processingLogo,setProcessingLogo] = useState(false);
  const [zoom,setZoom] = useState(100);
  const countedInvoice = useRef(false);
  const draft=history.current;
  const publicEditor=!save && !saveDraft;
  const l=editorLabels(language);
  function set(update:(d:Draft)=>Draft) {
    setHistory(h => ({past:[...h.past.slice(-49), h.current], current:update(h.current), future:[]}));
    setError("");
    setRequestId("");
  }
  function step(back:boolean) {
    setHistory(h => {
      if(back && h.past.length) return {past:h.past.slice(0,-1), current:h.past[h.past.length-1], future:[h.current,...h.future]};
      if(!back && h.future.length) return {past:[...h.past,h.current], current:h.future[0], future:h.future.slice(1)};
      return h;
    });
    setError("");
    setRequestId("");
  }
  const t = documentText(language);
  const router = useRouter();
  const replaceEmptyLine =
    draft.items.length === 1 &&
    !draft.items[0].description &&
    draft.items[0].quantity === "1" &&
    draft.items[0].price === "0" &&
    draft.items[0].discount === "0" &&
    draft.items[0].vat === initial.items[0]?.vat;
  function field<K extends keyof Draft>(key: K, v: Draft[K]) {
    set((d) => ({ ...d, [key]: v }));
    setError("");
    setRequestId("");
  }
  function item(n: number, key: keyof Item, v: string) {
    field(
      "items",
      draft.items.map((line, i) => (i === n ? { ...line, [key]: v } : line)),
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || processingLogo) return;
    setBusy(true);
    setError("");
    try {
      validateDraft(draft);
      if (save) {
        const key = requestId || crypto.randomUUID();
        setRequestId(key);
        const result = await save(draft, key);
        if (!result.id)
          throw Error(result.error || "Unable to issue document.");
        router.push("/workspace/documents/" + result.id);
      } else {
        const res = await fetch("/api/document-pdf", {
          method: "POST",
          credentials: "omit",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw Error(await res.text());
        const file = await res.blob();
        if (file.size === 0 || file.type.split(";")[0] !== "application/pdf") throw Error("Unable to download PDF.");
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = (draft.documentType || draft.kind) + "-draft.pdf";
        a.click();
        if (publicEditor) {
          if (draft.kind === "invoice" && !draft.documentType && !countedInvoice.current) {
            countedInvoice.current = true;
            countPublicEvent("invoice_created");
          }
          countPublicEvent("pdf_download");
        }
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }
    } catch (err) {
      setError(language === "en" && err instanceof Error ? err.message : t("Check the document details and try again."));
    } finally {
      setBusy(false);
    }
  }
  const txt = (
    k:
      | "seller"
      | "client"
      | "email"
      | "sellerAddress"
      | "clientAddress"
      | "notes",
    label: string,
    multiline = false,
  ) => (
    <label>
      {label}
      {multiline ? (
        <textarea
          value={draft[k]}
          maxLength={k === "notes" ? 1200 : 600}
          onChange={(e) => field(k, e.target.value)}
        />
      ) : (
        <input
          type={k === "email" ? "email" : "text"}
          value={draft[k]}
          maxLength={k === "email" ? 254 : 120}
          required={k !== "email"}
          onChange={(e) => field(k, e.target.value)}
        />
      )}
    </label>
  );
  return (
    <>
    {showPageHeading && <>
      <h1>{draft.documentType || draft.kind === "quote" ? documentTitle(draft,language) : t("Invoice generator")}</h1>
      <p>{({en:"Customize your document, review the totals and download a PDF.",fr:"Personnalisez votre document, vérifiez les totaux et téléchargez le PDF.",es:"Personaliza el documento, revisa los totales y descarga el PDF.",de:"Passe das Dokument an, prüfe die Summen und lade das PDF herunter.",ar:"خصّص مستندك وراجع الإجماليات ثم نزّل ملف PDF."})[language]}</p>
    </>}
    <div className="doc-grid" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <form className="doc-form" id="document-fields" onSubmit={submit}>
        <a href="#document-preview" className="doc-mobile-jump">{t("View live preview ↓")}</a>
        <div className="doc-toolbar">
          <button type="button" disabled={busy || !history.past.length} onClick={()=>step(true)}>{l("undo")}</button>
          <button type="button" disabled={busy || !history.future.length} onClick={()=>step(false)}>{l("redo")}</button>
        </div>
        <fieldset disabled={busy}>
          <legend>{t("Document settings")}</legend>
          <div className="doc-fields">
            <label>
              {t("Document type")}
              <select
                value={draft.documentType || draft.kind}
                onChange={(e) => {
                  const choice=e.target.value;
                  set(d => ({...d, kind:choice === "quote" ? "quote":"invoice",
                    due:choice === "receipt" || choice === "credit-note" ? d.date : d.due,
                    documentType:choice === "quote" || choice === "invoice" ? undefined : choice as Draft["documentType"]}));
                }}
              >
                <option value="invoice">{t("Invoice")}</option>
                <option value="quote">{t("Quote")}</option>
                {publicEditor && (["receipt","proforma","credit-note"] as const).map(type=>
                  <option key={type} value={type}>{documentTitle({...draft,documentType:type},language)}</option>)}
              </select>
            </label>
            <label>
              {t("Currency")}
              <select
                value={draft.currency}
                onChange={(e) =>
                  field("currency", e.target.value as Draft["currency"])
                }
              >
                <CurrencyOptions locale={language}/>
              </select>
            </label>
            <label>
              {t("Issue date")}
              <input
                required
                type="date"
                value={draft.date}
                onChange={(e) => {
                  const date=e.target.value;
                  set(d=>({...d,date,due:displaysDueDate(d) ? d.due : date}));
                }}
              />
            </label>
            {displaysDueDate(draft) && <label>
              {t(draft.kind === "quote" ? "Valid until" : "Due date")}
              <input
                required
                type="date"
                min={draft.date}
                value={draft.due}
                onChange={(e) => field("due", e.target.value)}
              />
            </label>}
            <label>
              {t("Template")}
              <select
                aria-label={t("Template")}
                value={draft.template}
                onChange={(e) => {
                  const t = templateFor(e.target.value);
                  if (publicEditor && t.id !== draft.template) countPublicEvent("template_selected");
                  set((d) => ({ ...d, template: t.id, accent: t.accent }));
                  setRequestId("");
                }}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Accent color")}
              <input
                type="color"
                value={draft.accent}
                onChange={(e) => field("accent", e.target.value)}
              />
            </label>
            <label>{t("Document language")}
              <select aria-label={t("Document language")} value={documentLanguage(draft.language)} onChange={(e) => field("language", documentLanguage(e.target.value))}>
                {Object.entries(languageNames).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
              </select>
            </label>
            <label>{t("Paper size")}
              <select aria-label={t("Paper size")} value={draft.paper || "A4"} onChange={(e) => field("paper", e.target.value === "Letter" ? "Letter" : "A4")}><option>A4</option><option>Letter</option></select>
            </label>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>{t("Business and client")}</legend>
          {clients.length > 0 && (
            <label>
              {t("Use a saved client")}
              <select
                value=""
                onChange={(e) => {
                  const c = clients.find((x) => x.id === e.target.value);
                  if (c) {
                    set((d) => ({
                      ...d,
                      client: c.name,
                      clientAddress: c.address || "",
                      email: c.email || "",
                    }));
                    setRequestId("");
                  }
                }}
              >
                <option value="">{t("Select client")}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="doc-fields">
            {txt("seller", t("Business name"))}
            {txt("client", t("Client name"))}
            {txt("sellerAddress", t("Business address and tax ID"), true)}
            {txt("clientAddress", t("Client address and tax ID"), true)}
            {txt("email", t("Client email"))}
          </div>
        </fieldset>
        {suggest && !busy && (
          <AiPanel
            key={draft.currency}
            generate={suggest}
            currency={draft.currency}
            capacity={replaceEmptyLine ? 100 : 100 - draft.items.length}
            add={(lines) =>
              field(
                "items",
                replaceEmptyLine ? lines : [...draft.items, ...lines],
              )
            }
          />
        )}
        {publicEditor && <Appearance lang={language} draft={draft} busy={busy || processingLogo} field={field} pending={setProcessingLogo}/>}
        <fieldset disabled={busy}>
          <legend>{t("Line items")}</legend>
          {draft.items.map((line, n) => (
            <div className="line-item" key={n}>
              <label>
                {t("Description")}
                <input
                  required
                  maxLength={200}
                  value={line.description}
                  onChange={(e) => item(n, "description", e.target.value)}
                />
              </label>
              <div className="doc-fields">
                {(["quantity", "price", "discount", "vat"] as const).map(
                  (k, j) => (
                    <label key={k}>
                      {t((["Quantity", "Unit price", "Discount %", "VAT %"] as const)[j])}
                      {j === 1 && <> (<bdi>{draft.currency}</bdi>)</>}
                      <input
                        inputMode="decimal"
                        required
                        value={line[k]}
                        onChange={(e) => item(n, k, documentDecimal(e.target.value, language))}
                      />
                    </label>
                  ),
                )}
              </div>
              <div className="doc-toolbar">
                <button type="button" disabled={draft.items.length >= 100} onClick={()=>{
                  const items=[...draft.items];items.splice(n+1,0,{...line});field("items",items);
                }}>{l("duplicate")} {n+1}</button>
                {([-1,1] as const).map(distance=><button type="button" key={distance}
                  disabled={n+distance<0 || n+distance>=draft.items.length}
                  onClick={()=>{
                    const items=[...draft.items];[items[n],items[n+distance]]=[items[n+distance],items[n]];field("items",items);
                  }}>{l(distance<0?"up":"down")} {n+1}</button>)}
              {draft.items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    field(
                      "items",
                      draft.items.filter((_, i) => i !== n),
                    )
                  }
                >
                  {t("Remove item")} {n + 1}
                </button>
              )}
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={draft.items.length >= 100}
            onClick={() => field("items", [...draft.items, emptyItem()])}
          >
            {t("+ Add item")}
          </button>
          {products.some((p) => p.currency === draft.currency) && (
            <label>
              {t("Add product or service")}
              <select
                value=""
                disabled={draft.items.length >= 100}
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value);
                  if (p) {
                    const line = {
                      ...emptyItem(),
                      description: p.name,
                      price: String(Number(p.unit_price)),
                      vat: String(p.tax_bps / 100),
                    };
                    field(
                      "items",
                      replaceEmptyLine ? [line] : [...draft.items, line],
                    );
                  }
                }}
              >
                <option value="">{t("Select from catalog")}</option>
                {products
                  .filter((p) => p.currency === draft.currency)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </fieldset>
        <fieldset disabled={busy}>
          <legend>{t("Notes")}</legend>
          {txt("notes", t("Payment instructions or terms"), true)}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {saveDraft && <button type="button" disabled={busy} onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const result = await saveDraft(draft);
            if (result.error) throw Error(result.error);
            router.push("/workspace/documents?saved=1");
          } catch (err) {
            setError(language === "en" && err instanceof Error ? err.message : t("Could not save the draft."));
          } finally { setBusy(false); }
        }}>{t("Save draft")}</button>}
        <button type="submit" className="doc-primary" disabled={busy || processingLogo}>
          {t(busy ? "Preparing…" : save ? draft.kind === "quote" ? "Issue quote" : "Issue invoice" : "Download PDF")}
        </button>
        {publicEditor && <DeviceDraft draft={draft} lang={language} busy={busy || processingLogo} restore={d=>set(()=>d)}/>}
      </form>
      <aside className="doc-preview" id="document-preview">
        <div className="doc-preview-bar"><h2>{t("Live preview")}</h2><span>{templateFor(draft.template).name}</span></div>
        <label className="doc-zoom">{l("zoom")} <select value={zoom} onChange={e=>setZoom(Number(e.target.value))}>
          {[75,100,125,150].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>
        <div className="doc-zoom-window"><div style={{width:zoom+"%"}}><div style={{zoom:zoom/100}}><Preview draft={draft} /></div></div></div>
        <a href="#document-fields" className="doc-mobile-jump">{t("Back to editor ↑")}</a>
      </aside>
    </div>
    </>
  );
}
