import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

async function success(call, operation) {
  const { data, error } = await call;
  if (error) throw new Error(operation + " failed (" + error.code + ")");
  return data;
}

function rejected(result, message) {
  assert.equal(result.error?.code, "P0001", "Expected a business rule to reject the write");
  assert.match(result.error.message, message);
}

// Caller provisions fresh synthetic workspaces and independently signs in each client.
// There are no provider endpoints, credentials, signup or automatic execution in this module.
export async function runFinance({ owner, second, editor, outsider, w, otherWorkspace }) {
  assert.ok(w && otherWorkspace && w !== otherWorkspace, "Two isolated workspaces required");
  assert.equal(new Set([owner, second, editor, outsider]).size, 4, "Independent clients required");
  const today = new Date().toISOString().slice(0, 10);
  const quoteBody = {
    kind: "quote", currency: "EUR", date: today, due: today, template: "signature",
    accent: "#F5BB48", seller: "Synthetic studio", sellerAddress: "Synthetic office",
    client: "Synthetic buyer", clientAddress: "Synthetic office", email: "", notes: "",
    items: [{ description: "Synthetic design", quantity: "1", price: "1000", discount: "0", vat: "0" }],
  };
  const transfer = randomUUID();
  const opened = await success(owner.rpc("pilot_open_draft", { w, transfer, body: quoteBody, quote: null }).single(), "explicit import");
  const issue = (client, draft, body) => client.rpc("issue_saved_draft", { w, draft_id: draft, expected: 1, body });
  const quote = await success(issue(owner, opened.id, quoteBody), "issue quote");
  const convert = client => client.rpc("pilot_open_draft", { w, quote, transfer: null, body: null }).single();
  rejected(await convert(owner), /Accepted quote required/);
  await success(editor.rpc("pilot_accept_quote", { w, quote }), "record acceptance");
  const [first, duplicate] = await Promise.all([owner, second].map(client => success(convert(client), "open conversion")));
  assert.deepEqual(first, duplicate);
  assert.equal(first.issued, false);
  const draft = await success(owner.from("document_drafts").select("payload").eq("workspace_id", w).eq("id", first.id).single(), "read conversion");
  const [invoice, retryInvoice] = await Promise.all([owner, second].map(client => success(issue(client, first.id, draft.payload), "issue conversion")));
  assert.equal(invoice, retryInvoice);
  assert.deepEqual(await success(convert(owner), "replay conversion"), { id: invoice, issued: true });

  const balances = client => client.rpc("pilot_balances", { w }).eq("invoice_id", invoice);
  async function position(cash, credit, balance) {
    const rows = await success(balances(owner), "invoice balance");
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.deepEqual([row.currency, row.total_minor, row.cash_minor, row.credit_minor, row.balance_minor],
      ["EUR", "100000", cash, credit, balance]);
    return row;
  }
  const number = (await position("0", "0", "100000")).number;
  const args = (entry_kind, amount_minor, reverses = null) => ({
    w, doc: invoice, request_id: randomUUID(), entry_kind, amount_minor, reverses, effective_on: draft.payload.date,
  });
  const record = (client, entry) => client.rpc("pilot_record_settlement", entry);
  const creditBody = { ...draft.payload, documentType: "credit-note", originalDocumentId: invoice, originalNumber: number,
    items: [{ ...draft.payload.items[0], price: "100" }] };
  const credit = () => success(owner.rpc("issue_document", { p_workspace: w, p_request: randomUUID(), p_doc: creditBody }), "issue credit");

  const deposit = args("deposit", "30000");
  const deposits = await Promise.all([owner, second].map(client => success(record(client, deposit), "retry deposit")));
  assert.equal(deposits[0], deposits[1]);
  rejected(await record(owner, { ...deposit, amount_minor: "29999" }), /Request already used/);
  await credit();
  await position("30000", "10000", "60000");

  const race = await Promise.all([record(owner, args("payment", "40000")), record(editor, args("payment", "40000"))]);
  const committed = race.filter(result => !result.error);
  assert.equal(committed.length, 1);
  rejected(race.find(result => result.error), /exceeds balance/);
  await position("70000", "10000", "20000");
  const reversal = args("reversal", "40000", committed[0].data);
  rejected(await record(editor, reversal), /Owner required/);
  await success(record(owner, reversal), "reverse winning payment");
  await position("30000", "10000", "60000");
  await success(record(editor, args("payment", "60000")), "settle remaining balance");
  await credit();
  await position("90000", "20000", "-10000");
  await success(record(owner, args("refund", "10000")), "refund customer credit");
  await position("80000", "20000", "0");

  assert.deepEqual(await success(balances(outsider), "other tenant balance"), []);
  rejected(await record(outsider, args("deposit", "1")), /Permission denied/);
  rejected(await record(outsider, { ...args("deposit", "1"), w: otherWorkspace }), /Invalid invoice/);
  const exported = await success(owner.rpc("workspace_export", { w }), "owner export");
  const exportedBalance = exported.invoice_balances.filter(row => row.invoice_id === invoice);
  assert.equal(exportedBalance.length, 1);
  assert.equal(exportedBalance[0].balance_minor, "0");
  assert.equal(exported.manual_settlements.filter(row => row.invoice_id === invoice).length, 5);
  assert.equal(exported.quote_conversions.filter(row => row.invoice_id === invoice && row.quote_id === quote).length, 1);
  return { currency: "EUR", issuedDocuments: 4, quoteConversions: 1, concurrentAllocationWinners: 1,
    manualEntries: 5, netCashMinor: "80000", creditsMinor: "20000", outstandingMinor: "0" };
}
