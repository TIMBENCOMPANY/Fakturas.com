import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import jsQR from "jsqr";
import { expect, it } from "vitest";
import { emptyDraft, emptyItem } from "@/lib/documents/model";
import { renderPdf } from "@/lib/documents/pdf";

it.skipIf(spawnSync("pdftoppm", ["-v"]).status !== 0)("decodes the issuer verification QR from a rasterized issued PDF", async () => {
  const id = "facade00-1234-4abc-8bbb-000000000001";
  const directory = mkdtempSync(join(tmpdir(), "fakturas-qr-"));
  try {
    const draft = { ...emptyDraft(), seller: "Studio", client: "Buyer", items: [{ ...emptyItem(), description: "Service", price: "10" }] };
    const path = join(directory, "issued.pdf");
    writeFileSync(path, await renderPdf(draft, "INV-0001", id));
    const output = join(directory, "page");
    execFileSync("pdftoppm", ["-r", "144", "-singlefile", path, output]);
    const ppm = readFileSync(output + ".ppm");
    const header = /^P6\s+(\d+)\s+(\d+)\s+255\r?\n/.exec(ppm.subarray(0, 100).toString("ascii"));
    if (!header) throw Error("Unexpected raster format");
    const width = Number(header[1]), height = Number(header[2]);
    const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
    for (let offset = 0; offset < width * height; offset++) {
      const source = header[0].length + offset * 3;
      pixels.set(ppm.subarray(source, source + 3), offset * 4);
    }
    expect(jsQR(pixels, width, height)?.data).toBe("https://fakturas.com/verify#" + id);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30000);
