"use client";
import { useActionState } from "react";
import { makeArchiveLink } from "./actions";
export function ArchiveShare({ name }: { name: string }) {
  const [result, action, pending] = useActionState(makeArchiveLink, {
    url: "",
    error: "",
  });
  return (
    <form action={action}>
      <input name="name" value={name} type="hidden" />
      <button disabled={pending} className="ws-secondary">
        Create 10-minute download link
      </button>
      {result.url && (
        <label>
          Shareable download link
          <input
            readOnly
            value={result.url}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
      {result.error && <p role="alert">{result.error}</p>}
    </form>
  );
}
