import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";

const magic = Buffer.from("FAKTURAS-ARCHIVE-1\n");
const objectPath = /^[a-f0-9-]{36}\/[a-f0-9-]{36}\.pdf$/;

function key() {
  const value = process.env.FAKTURAS_ARCHIVE_KEY;
  if (!value || !/^[0-9a-f]{64}$/i.test(value)) throw Error("Archive key unavailable");
  return Buffer.from(value, "hex");
}

function seal(bytes: Uint8Array, context: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), nonce);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([magic, nonce, cipher.getAuthTag(), encrypted]);
}

function open(bytes: Uint8Array, context: string) {
  const body = Buffer.from(bytes);
  if (!body.subarray(0, magic.length).equals(magic)) throw Error("Unsupported archive format");
  const offset = magic.length;
  const decipher = createDecipheriv("aes-256-gcm", key(), body.subarray(offset, offset + 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(body.subarray(offset + 12, offset + 28));
  return Buffer.concat([decipher.update(body.subarray(offset + 28)), decipher.final()]);
}

export const encryptArchive = (pdf: Uint8Array, path: string) => seal(pdf, "pdf/" + path);
export const decryptArchive = (body: Uint8Array, path: string) => open(body, "pdf/" + path);
const fingerprint = (body: Uint8Array) => createHash("sha256").update(body).digest("hex");

export function archiveShareToken(path: string, signedUrl: string, ciphertext: Uint8Array) {
  decryptArchive(ciphertext, path);
  const grant = {path, signedUrl, hash: fingerprint(ciphertext), expires: Date.now() + 600_000};
  return "a-" + seal(Buffer.from(JSON.stringify(grant)), "share/v1").toString("base64url");
}

export async function readArchiveShare(token: string, transport: typeof fetch = fetch) {
  if (!/^a-[A-Za-z0-9_-]{80,4096}$/.test(token)) throw Error("Invalid archive link");
  const grant = JSON.parse(open(Buffer.from(token.slice(2), "base64url"), "share/v1").toString());
  const url = new URL(grant.signedUrl);
  if (grant.expires <= Date.now() || !objectPath.test(grant.path) ||
      url.origin !== process.env.NEXT_PUBLIC_SUPABASE_URL || url.protocol !== "https:" ||
      url.pathname !== "/storage/v1/object/sign/fakturas-documents/" + grant.path) throw Error("Invalid archive link");
  url.searchParams.set("cacheNonce", randomUUID());
  const response = await transport(url, {cache:"no-store", redirect:"error", signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw Error("Archive unavailable");
  const encrypted = new Uint8Array(await response.arrayBuffer());
  if (fingerprint(encrypted) !== grant.hash) throw Error("Archive replaced");
  return decryptArchive(encrypted, grant.path);
}
