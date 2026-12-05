export const publicEvents = [
  "invoice_created",
  "pdf_download",
  "template_selected",
  "calculator_used",
] as const;
export type PublicEvent = typeof publicEvents[number];

export function isPublicEvent(value: unknown): value is PublicEvent {
  return publicEvents.some(event => event === value);
}

export const consentKey = "fakturas:usage-consent:v1";
export type Choice = "granted" | "denied";
const lifetime = 180 * 24 * 60 * 60 * 1000;

export function storedChoice(storage: Storage, now = Date.now()): Choice | null {
  try {
    const value = JSON.parse(storage.getItem(consentKey) ?? "null");
    if (value?.choice !== "granted" && value?.choice !== "denied") return null;
    if (!Number.isSafeInteger(value.until) || value.until <= now || value.until > now + lifetime) return null;
    return value.choice;
  } catch {
    return null;
  }
}

export function saveChoice(storage: Storage, choice: Choice) {
  storage.setItem(consentKey, JSON.stringify({choice, until: Date.now() + lifetime}));
}
