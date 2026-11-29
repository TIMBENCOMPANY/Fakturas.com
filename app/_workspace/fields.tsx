import { workspaceText, type WorkspaceMessage } from "@/lib/i18n/workspace";
import { currencies } from "@/lib/documents/model";
export function CurrencyField({ value, locale = "en" }: { value: string; locale?: string }) {
  const t = workspaceText(locale);
  return (
    <label>
      {t("Currency")}
      <select name="currency" defaultValue={value}>
        {Object.keys(currencies).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}
export function TaxField({ value, locale = "en" }: { value: number; locale?: string }) {
  const t = workspaceText(locale);
  return (
    <label>
      {t("VAT rate (%)")}
      <input
        type="number"
        name="vat"
        step=".01"
        min="0"
        max="100"
        defaultValue={value / 100}
        required
      />
    </label>
  );
}
export function Notice({ error, saved, locale = "en" }: { error?: string; saved?: string; locale?: string }) {
  const t = workspaceText(locale);
  const reasons: Record<string, WorkspaceMessage> = {
    account:
      "Delete owned workspaces first, sign in again, and confirm your email.",
    permission: "Your role does not allow that action.",
    confirmation: "Enter the exact workspace name to confirm.",
    save: "Check your entries and try again. If you recently made many edits, wait a minute.",
    delete: "Unable to delete this record.",
  };
  return error ? (
    <p role="alert">{t(Object.hasOwn(reasons, error) ? reasons[error] : "Unable to complete this request.")}</p>
  ) : saved ? (
    <p role="status">{t("Changes saved.")}</p>
  ) : null;
}
