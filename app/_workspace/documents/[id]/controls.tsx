"use client";
import { workspaceText, recordLabel } from "@/lib/i18n/workspace";
import { useState } from "react";
import { emailDocument, shareDocument, updateStatus } from "../actions";
export function Controls({
  id,
  kind,
  status,
  canEmail,
  locale,
}: {
  id: string;
  kind: string;
  status: string;
  canEmail: boolean;
  locale: string;
}) {
  const t = workspaceText(locale);
  const [message, setMessage] = useState(""),
    [path, setPath] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(
    fn: () => Promise<{ error?: string; path?: string }>,
    success: string,
    sharing = false,
  ) {
    setBusy(true);
    setMessage("");
    try {
      const r = await fn();
      if (r.error) setMessage(recordLabel(r.error, locale));
      else {
        setMessage(success);
        if (sharing)
          setPath(r.path ? new URL(r.path, location.origin).href : "");
      }
    } catch {
      setMessage(t("Could not complete this action."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="doc-actions">
        {canEmail && status === "issued" && (
          <button
            disabled={busy}
            onClick={() =>
              run(() => emailDocument(id), t("Email accepted for delivery."))
            }
          >
            {t("Send PDF by email")}
          </button>
        )}
        {["issued", "sent"].includes(status) && (
          <button
            disabled={busy}
            onClick={() =>
              run(
                () =>
                  updateStatus(id, kind === "invoice" ? "paid" : "accepted"),
                t("Status updated."),
              )
            }
          >
            {kind === "invoice" ? t("Mark paid") : t("Mark accepted")}
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            run(
              () => shareDocument(id, false),
              t("Link valid for seven days. Creating another link replaces this one."),
              true,
            )
          }
        >
          {t("Create sharing link")}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(() => shareDocument(id, true), t("Sharing revoked."), true)
          }
        >
          {t("Revoke link")}
        </button>
      </div>
      <p role="status">{message}</p>
      {path && (
        <label>
          {t("Share PDF")}{" "}
          <input readOnly value={path} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}
