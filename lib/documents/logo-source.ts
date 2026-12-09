const maxFileBytes = 2_000_000;
const maxSide = 4096;

// Inspect the declared dimensions before handing compressed bytes to the browser decoder.
export function checkLogoSource(bytes: Uint8Array, mime: string) {
  if (bytes.length < 24 || bytes.length > maxFileBytes) throw Error("Invalid image size");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (mime === "image/png" && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a &&
      view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452) {
    checkDimensions(view.getUint32(16), view.getUint32(20));
    return;
  }
  if (mime !== "image/jpeg" || view.getUint16(0) !== 0xffd8) throw Error("Unknown image format");
  let offset = 2;
  while (offset + 4 < bytes.length && bytes[offset] === 0xff) {
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) break;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) break;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 8) {
      checkDimensions(view.getUint16(offset + 5), view.getUint16(offset + 3));
      return;
    }
    offset += length;
  }
  throw Error("Missing JPEG frame");
}

function checkDimensions(width: number, height: number) {
  if (!width || !height || width > maxSide || height > maxSide) throw Error("Invalid image dimensions");
}

export async function validateLogoFile(file: File) {
  if (file.size > maxFileBytes) throw Error("Image too large");
  checkLogoSource(new Uint8Array(await file.arrayBuffer()), file.type);
}
