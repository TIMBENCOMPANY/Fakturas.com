"use client";
import { useState } from "react";
import { emailDocument, shareDocument, updateStatus } from "../actions";
export function Controls({
  id,
  kind,
  status,
  canEmail,
}: {
  id: string;
  kind: string;
  status: string;
  canEmail: boolean;
}) {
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
      if (r.error) setMessage(r.error);
      else {
        setMessage(success);
        if (sharing)
          setPath(r.path ? new URL(r.path, location.origin).href : "");
      }
    } catch {
      setMessage("Could not complete this action.");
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
              run(() => emailDocument(id), "Email accepted for delivery.")
            }
          >
            Send PDF by email
          </button>
        )}
        {["issued", "sent"].includes(status) && (
          <button
            disabled={busy}
            onClick={() =>
              run(
                () =>
                  updateStatus(id, kind === "invoice" ? "paid" : "accepted"),
                "Status updated.",
              )
            }
          >
            Mark {kind === "invoice" ? "paid" : "accepted"}
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            run(
              () => shareDocument(id, false),
              "Link valid for seven days. Creating another link replaces this one.",
              true,
            )
          }
        >
          Create sharing link
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(() => shareDocument(id, true), "Sharing revoked.", true)
          }
        >
          Revoke link
        </button>
      </div>
      <p role="status">{message}</p>
      {path && (
        <label>
          Share PDF{" "}
          <input readOnly value={path} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}
