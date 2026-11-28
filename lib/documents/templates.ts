export type Layout = "band" | "rule" | "sidebar" | "masthead";
export const templates = [
  [
    "signature",
    "Signature",
    "#F5BB48",
    "band",
    "A gold-accented header and generous spacing.",
  ],
  [
    "atelier",
    "Atelier",
    "#825547",
    "sidebar",
    "A warm vertical rule for creative studios.",
  ],
  [
    "ledger",
    "Ledger",
    "#2E4E42",
    "rule",
    "A restrained ledger with forest-green rules.",
  ],
  [
    "studio",
    "Studio",
    "#304E8C",
    "band",
    "A bold cobalt header for project work.",
  ],
  [
    "editorial",
    "Editorial",
    "#743448",
    "masthead",
    "A centered masthead in deep burgundy.",
  ],
  [
    "nordic",
    "Nordic",
    "#37646D",
    "rule",
    "A quiet teal accent and clean columns.",
  ],
  [
    "executive",
    "Executive",
    "#29354D",
    "sidebar",
    "A navy sidebar for business services.",
  ],
  ["mono", "Mono", "#242424", "masthead", "A monochrome, centered document."],
  [
    "horizon",
    "Horizon",
    "#096B62",
    "band",
    "An ocean-green header with crisp totals.",
  ],
  [
    "blueprint",
    "Blueprint",
    "#375E83",
    "sidebar",
    "A steel-blue line for technical services.",
  ],
  [
    "copper",
    "Copper",
    "#8B4D30",
    "masthead",
    "A centered heading with copper details.",
  ],
  [
    "classic",
    "Classic",
    "#404B50",
    "rule",
    "A traditional layout with charcoal rules.",
  ],
].map(([id, name, accent, layout, description]) => ({
  id,
  name,
  accent,
  layout: layout as Layout,
  tableStyle: ["ledger", "studio", "executive", "editorial"].includes(id)
    ? "ruled"
    : ["horizon", "blueprint", "copper", "classic"].includes(id)
      ? "compact"
      : "open",
  description,
}));
export function templateFor(id: string) {
  return templates.find((template) => template.id === id) ?? templates[0];
}
export function foregroundOn(accent: string) {
  const luminance = [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const value = parseInt(accent.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return (
      sum +
      weight *
        (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
  return luminance > 0.179 ? "#000000" : "#ffffff";
}
