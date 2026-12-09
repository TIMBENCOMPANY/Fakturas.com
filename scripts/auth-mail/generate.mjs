import { mkdir, writeFile } from "node:fs/promises";
import { providerTemplate } from "./render.mjs";

const local = new URL("../../tests/accounts/supabase/templates/", import.meta.url);
const pilot = new URL("../../staging/auth-mail/", import.meta.url);
await mkdir(pilot, { recursive: true });
for (const [kind, filename] of Object.entries({
  confirmation: "confirmation", recovery: "recovery", security: "password_changed", welcome: "welcome",
})) {
  if (kind !== "welcome") await writeFile(new URL(filename + ".html", local), providerTemplate(kind));
  const pilotName = kind === "confirmation" ? "invite" : filename;
  await writeFile(new URL(pilotName + ".html", pilot), providerTemplate(kind, true));
}
