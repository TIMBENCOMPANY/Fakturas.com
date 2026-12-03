export type Layout = "band" | "rule" | "sidebar" | "masthead";
// Print-space coordinates measured from the top starting edge of an A4 sheet.
// The same marks decorate gallery samples, browser previews and exported pages.
type Rule = readonly [x: number, y: number, width: number, height: number];
// Heading point size, item leading and space after each item. Layout and
// stationery rules remain independently customizable through the accent.
const typography: Record<string, readonly [number, number, number]> = {
  signature:[27,15,9], atelier:[24,16,10], ledger:[22,13,6],
  studio:[31,15,8], editorial:[31,17,11], nordic:[23,16,11],
  executive:[25,15,8], mono:[21,14,7], horizon:[25,14,6],
  blueprint:[21,14,5], copper:[28,16,7], classic:[24,15,6],
};
const pageRules: Record<string, readonly Rule[]> = {
  signature: [[0,836,595,6]],
  atelier: [[20,0,2,842], [24,24,50,2]],
  ledger: [[40,22,515,2],[40,27,515,1],[40,836,515,1]],
  studio: [[0,831,198,11],[202,831,96,11]],
  editorial: [[236,12,123,3],[267,18,61,1]],
  nordic: [[40,15,70,7],[40,837,70,2]],
  executive: [[21,0,4,842],[30,0,1,842],[565,12,16,2]],
  mono: [[16,12,563,2],[16,12,2,818],[577,12,2,818],[16,828,563,2]],
  horizon: [[0,9,595,4],[0,16,595,1],[0,835,595,7]],
  blueprint: [[20,18,34,1],[29,9,1,28],[541,18,34,1],[566,9,1,28],[541,821,34,1],[566,807,1,28]],
  copper: [[40,18,225,1],[330,18,225,1],[286,15,23,6]],
  classic: [[35,18,525,1],[35,22,525,2],[35,834,525,2],[35,839,525,1]],
};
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
  rules: pageRules[id],
  headingSize: typography[id][0],
  itemLeading: typography[id][1],
  itemGap: typography[id][2],
  tintedColumns: ["ledger","studio","executive","blueprint"].includes(id),
  tintedTotal: ["atelier","nordic","horizon","copper"].includes(id),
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
