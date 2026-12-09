import { describe, expect, it } from "vitest";
import { checkLogoSource } from "../../lib/documents/logo-source";

function pngHeader(width: number, height: number) {
  const header = new Uint8Array(24);
  const view = new DataView(header.buffer);
  [0x89504e47, 0x0d0a1a0a, 13, 0x49484452, width, height].forEach((word, index) => view.setUint32(index * 4, word));
  return header;
}

describe("issuer logo input bounds before browser decoding", () => {
  it("accepts both proportional limits and verifies the declared MIME type", () => {
    const png = pngHeader(4096, 1);
    expect(() => checkLogoSource(png, "image/png")).not.toThrow();
    expect(() => checkLogoSource(png, "image/jpeg")).toThrow();
    expect(() => checkLogoSource(png, "image/svg+xml")).toThrow();
  });

  it("rejects zero dimensions, oversize files and either oversized side", () => {
    for (const [width, height] of [[0, 1], [100, 0], [4097, 8], [1, 4097]]) {
      expect(() => checkLogoSource(pngHeader(width, height), "image/png")).toThrow();
    }
    expect(() => checkLogoSource(new Uint8Array(2_000_001), "image/png")).toThrow();
  });

  it("checks JPEG frame dimensions beyond metadata and rejects truncated frames", () => {
    const bytes = new Uint8Array(30);
    bytes.set([0xff, 0xd8, 0xff, 0xe0, 0, 5, 0, 0, 0, 0xff, 0xc2, 0, 17, 8, 0, 80, 0, 200]);
    expect(() => checkLogoSource(bytes, "image/jpeg")).not.toThrow();
    bytes[16] = 17;
    expect(() => checkLogoSource(bytes, "image/jpeg")).toThrow();
    bytes[12] = 100;
    expect(() => checkLogoSource(bytes, "image/jpeg")).toThrow();
  });
});
