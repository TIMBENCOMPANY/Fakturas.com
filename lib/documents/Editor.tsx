"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  currencies,
  emptyItem,
  validateDraft,
  type Draft,
  type Item,
} from "./model";
import { templateFor, templates } from "./templates";
import { Preview } from "./Preview";
import { AiPanel, type Suggest } from "./ai-panel";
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
  initial: Draft;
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
  clients = [],
  products = [],
  save,
  suggest,
  saveDraft,
}: Props) {
  const [draft, set] = useState(initial),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const router = useRouter();
  const replaceEmptyLine =
    draft.items.length === 1 &&
    !draft.items[0].description &&
    draft.items[0].price === "0";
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
    if (busy) return;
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw Error(await res.text());
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement("a");
        a.href = url;
        a.download = draft.kind + "-draft.pdf";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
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
    <div className="doc-grid">
      <form className="doc-form" id="document-fields" onSubmit={submit}>
        <a href="#document-preview" className="doc-mobile-jump">View live preview ↓</a>
        <fieldset disabled={busy}>
          <legend>Document settings</legend>
          <div className="doc-fields">
            <label>
              Document type
              <select
                value={draft.kind}
                onChange={(e) => field("kind", e.target.value as Draft["kind"])}
              >
                <option value="invoice">Invoice</option>
                <option value="quote">Quote</option>
              </select>
            </label>
            <label>
              Currency
              <select
                value={draft.currency}
                onChange={(e) =>
                  field("currency", e.target.value as Draft["currency"])
                }
              >
                {Object.keys(currencies).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Issue date
              <input
                required
                type="date"
                value={draft.date}
                onChange={(e) => field("date", e.target.value)}
              />
            </label>
            <label>
              {draft.kind === "quote" ? "Valid until" : "Due date"}
              <input
                required
                type="date"
                min={draft.date}
                value={draft.due}
                onChange={(e) => field("due", e.target.value)}
              />
            </label>
            <label>
              Template
              <select
                aria-label="Template"
                value={draft.template}
                onChange={(e) => {
                  const t = templateFor(e.target.value);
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
              Accent color
              <input
                type="color"
                value={draft.accent}
                onChange={(e) => field("accent", e.target.value)}
              />
            </label>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Business and client</legend>
          {clients.length > 0 && (
            <label>
              Use a saved client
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
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="doc-fields">
            {txt("seller", "Business name")}
            {txt("client", "Client name")}
            {txt("sellerAddress", "Business address and tax ID", true)}
            {txt("clientAddress", "Client address and tax ID", true)}
            {txt("email", "Client email")}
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
        <fieldset disabled={busy}>
          <legend>Line items</legend>
          {draft.items.map((line, n) => (
            <div className="line-item" key={n}>
              <label>
                Description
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
                      {["Quantity", "Unit price", "Discount %", "VAT %"][j]}
                      <input
                        inputMode="decimal"
                        required
                        value={line[k]}
                        onChange={(e) => item(n, k, e.target.value)}
                      />
                    </label>
                  ),
                )}
              </div>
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
                  Remove item {n + 1}
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            disabled={draft.items.length >= 100}
            onClick={() => field("items", [...draft.items, emptyItem()])}
          >
            + Add item
          </button>
          {products.some((p) => p.currency === draft.currency) && (
            <label>
              Add product or service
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
                      draft.items.length === 1 && !draft.items[0].description
                        ? [line]
                        : [...draft.items, line],
                    );
                  }
                }}
              >
                <option value="">Select from catalog</option>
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
          <legend>Notes</legend>
          {txt("notes", "Payment instructions or terms", true)}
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
            setError(err instanceof Error ? err.message : "Could not save the draft.");
          } finally { setBusy(false); }
        }}>Save draft</button>}
        <button type="submit" className="doc-primary" disabled={busy}>
          {busy ? "Preparing…" : save ? "Issue " + draft.kind : "Download PDF"}
        </button>
      </form>
      <aside className="doc-preview" id="document-preview">
        <div className="doc-preview-bar"><h2>Live preview</h2><span>{templateFor(draft.template).name}</span></div>
        <Preview draft={draft} />
        <a href="#document-fields" className="doc-mobile-jump">Back to editor ↑</a>
      </aside>
    </div>
  );
}
