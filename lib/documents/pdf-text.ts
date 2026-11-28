import bidiFactory from "bidi-js";

const bidi = bidiFactory();

// Fontkit shapes Arabic glyphs inside a run. Resolve the visual order of runs
// separately so currency codes, dates and invoice numbers retain their order.
export function pdfTextRuns(text: string, rtl: boolean): string[] {
  if (!/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text)) return [text];
  const embedding = bidi.getEmbeddingLevels(text, rtl ? "rtl" : "ltr");
  const indices = bidi.getReorderedIndices(text, embedding);
  const runs: string[] = [];
  for (let i = 0; i < indices.length;) {
    const first = indices[i];
    const level = embedding.levels[first];
    const reversed = level % 2 === 1;
    let last = first;
    i++;
    const mirrored = reversed && bidi.getMirroredCharacter(text[first]);
    if (mirrored) {
      runs.push(mirrored);
      continue;
    }
    const step = reversed ? -1 : 1;
    while (i < indices.length && indices[i] === last + step &&
      embedding.levels[indices[i]] === level &&
      !(reversed && bidi.getMirroredCharacter(text[indices[i]]))) {
      last = indices[i++];
    }
    runs.push(text.slice(Math.min(first, last), Math.max(first, last) + 1));
  }
  return runs;
}
