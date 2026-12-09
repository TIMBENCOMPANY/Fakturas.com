export type Layout = "band" | "rule" | "sidebar" | "masthead";
// Print-space coordinates measured from the top starting edge of an A4 sheet.
// The same marks decorate gallery samples, browser previews and exported pages.
type Rule = readonly [x: number, y: number, width: number, height: number];
// Heading point size, item leading and space after each item. Layout and
// stationery rules remain independently customizable through the accent.
const typography: Record<string, readonly [number, number, number]> = {
  meridian:[29,15,8], pavilion:[27,16,7], signature:[30,15,8], atelier:[24,16,10], ledger:[22,13,6],
  studio:[31,15,8], editorial:[31,17,11], nordic:[23,16,11],
  executive:[25,15,8], mono:[21,14,7], horizon:[25,14,6],
  blueprint:[21,14,5], copper:[28,16,7], classic:[24,15,6],
};
const pageRules: Record<string, readonly Rule[]> = {
  signature: [], meridian: [[40,795,35,1]], pavilion: [[272,795,51,1]],
  atelier: [[20,132,2,654], [20,786,28,2]],
  ledger: [[40,834,515,2],[40,839,515,1]],
  studio: [[0,831,198,11],[202,831,96,11]],
  editorial: [[235,833,125,1],[274,837,47,1]],
  nordic: [[40,834,48,4]],
  executive: [[17,130,3,652],[24,130,1,652]],
  mono: [[16,140,1,646],[578,140,1,646],[16,834,563,1]],
  horizon: [[0,832,595,2],[0,838,595,4]],
  blueprint: [[18,123,20,1],[28,113,1,21],[557,123,20,1],[567,113,1,21],[557,821,20,1],[567,811,1,21]],
  copper: [[40,834,224,1],[331,834,224,1],[287,832,21,4]],
  classic: [[35,832,525,1],[35,836,525,2]],
};
export const templates = [
  [
    "signature",
    "Signature",
    "#F5BB48",
    "band",
    "A framed invoice with a gold table header and matching total.",
  ],
  ["meridian","Meridian","#DBAB55","rule","Fine twin rules and a serif title in brushed gold."],
  ["pavilion","Pavilion","#E4B966","masthead","An inset gold title rule and a compact, architectural header."],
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
  composition: id,
  family: ["signature","meridian","pavilion"].includes(id),
  recipientFirst: ["atelier","studio","blueprint","copper"].includes(id),
  columnHead: ["signature","meridian","pavilion","studio","executive"].includes(id) ? "solid" :
    ["ledger","blueprint","horizon"].includes(id) ? "tint" :
    ["editorial","mono","classic"].includes(id) ? "double" : "line",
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
