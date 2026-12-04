import { afterEach, expect, it, vi } from "vitest";
import { archiveShareToken, decryptArchive, encryptArchive, readArchiveShare } from "@/lib/trust/archive-privacy";

const path = "aa000000-0000-4000-8000-000000000001/bb000000-0000-4000-8000-000000000001.pdf";
const origin = "https://example.supabase.co";
const pdf = Buffer.from("%PDF-synthetic");
afterEach(() => {vi.unstubAllEnvs(); vi.useRealTimers();});

it("binds private bytes to their path and rejects damaged ciphertext", () => {
  vi.stubEnv("FAKTURAS_ARCHIVE_KEY","12".repeat(32));
  const encrypted = encryptArchive(pdf,path);
  expect(encrypted.includes(pdf)).toBe(false);
  expect(decryptArchive(encrypted,path)).toEqual(pdf);
  expect(() => decryptArchive(encrypted,path+"x")).toThrow();
  encrypted[encrypted.length-1] ^= 1;
  expect(() => decryptArchive(encrypted,path)).toThrow();
});

it("rechecks the object on every share read, binds its incarnation and enforces expiry", async () => {
  vi.stubEnv("FAKTURAS_ARCHIVE_KEY","12".repeat(32));
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL",origin);
  const encrypted = encryptArchive(pdf,path);
  const token = archiveShareToken(path,origin+"/storage/v1/object/sign/fakturas-documents/"+path+"?token=fixture",encrypted);
  const transport = vi.fn().mockResolvedValueOnce(new Response(new Uint8Array(encrypted)))
    .mockResolvedValueOnce(new Response(null,{status:404}))
    .mockResolvedValueOnce(new Response(new Uint8Array(encryptArchive(pdf,path))));
  expect(await readArchiveShare(token,transport)).toEqual(pdf);
  await expect(readArchiveShare(token,transport)).rejects.toThrow("unavailable");
  await expect(readArchiveShare(token,transport)).rejects.toThrow("replaced");
  expect(transport.mock.calls[0][0].href).not.toBe(transport.mock.calls[1][0].href);
  expect(transport.mock.calls[0][1]).toMatchObject({cache:"no-store",redirect:"error"});
  vi.useFakeTimers(); vi.setSystemTime(Date.now()+601000);
  await expect(readArchiveShare(token,transport)).rejects.toThrow();
  expect(transport).toHaveBeenCalledTimes(3);
});
