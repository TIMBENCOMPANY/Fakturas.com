"use client";
import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import { useActionState } from "react";
import { makeArchiveLink } from "./actions";
export function ArchiveShare({ name, locale }: { name: string; locale: string }) {
  const [result, action, pending] = useActionState(makeArchiveLink, {
    url: "",
    error: "",
  });
  const t = workspaceText(locale);
  return (
    <form action={action}>
      <input name="name" value={name} type="hidden" />
      <button disabled={pending} className="ws-secondary">
        {t("Create 10-minute download link")}
      </button>
      {result.url && (
        <label>
          {t("Shareable download link")}
          <input
            readOnly
            value={result.url.startsWith("/") ? new URL(result.url, window.location.origin).href : result.url}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
      {result.error && <p role="alert">{recordLabel(result.error, locale)}</p>}
    </form>
  );
}
