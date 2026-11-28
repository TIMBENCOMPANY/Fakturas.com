"use client";
import { useState } from "react";
import type { Currency, Item } from "./model";
export type Suggest = (
  prompt: string,
  currency: Currency,
) => Promise<{ items?: Item[]; error?: string }>;
export function AiPanel({
  generate,
  currency,
  add,
  capacity,
}: {
  generate: Suggest;
  currency: Currency;
  add: (items: Item[]) => void;
  capacity: number;
}) {
  const [text, setText] = useState(""),
    [result, setResult] = useState<Item[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function generateItems() {
    setBusy(true);
    setError("");
    setResult([]);
    try {
      const answer = await generate(text, currency);
      if (answer.error) setError(answer.error);
      else if (answer.items) setResult(answer.items);
    } catch {
      setError("Could not request suggestions.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy}>
      <legend>AI drafting</legend>
      <label>
        Describe the work
        <textarea
          maxLength={2000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setResult([]);
          }}
        />
      </label>
      <p>
        Send the description above to OpenAI for suggested line items. Review
        quantities and prices before adding them.
      </p>
      <button type="button" disabled={!text.trim()} onClick={generateItems}>
        {busy ? "Requesting suggestions…" : "Send description to OpenAI"}
      </button>
      {error && <p role="alert">{error}</p>}
      {result.length > 0 && (
        <div>
          <ul>
            {result.map((line, i) => (
              <li key={i}>
                {line.description} · {line.quantity} × {line.price} {currency}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={result.length > capacity}
            onClick={() => {
              add(result);
              setResult([]);
            }}
          >
            Add reviewed items
          </button>
          {result.length > capacity && (
            <p>These suggestions exceed the 100-item document limit.</p>
          )}
        </div>
      )}
    </fieldset>
  );
}
