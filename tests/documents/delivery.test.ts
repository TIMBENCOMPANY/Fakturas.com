import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { emptyDraft, emptyItem } from "@/lib/documents/model";
const context = vi.hoisted(() => ({ workspace: vi.fn() }));
vi.mock("@/lib/db/server", () => ({ requireWorkspace: context.workspace }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { emailDocument } from "@/app/_workspace/documents/actions";
const id = "f89ac6db-0e50-4ba2-b2d2-909ea1ed21a3";
const doc = {
  ...emptyDraft(),
  seller: "Studio",
  client: "Customer",
  email: "client@example.org",
  items: [{ ...emptyItem(), description: "Service", price: "100" }],
};
const sent = vi.fn();
const rpc = vi.fn();
beforeEach(() => {
  vi.stubEnv("RESEND_ENABLED", "true");
  vi.stubEnv("RESEND_FROM", "billing@example.test");
  vi.stubEnv("RESEND_API_KEY", "test-only");
  vi.stubGlobal("fetch", sent);
  sent.mockImplementation(async () => Response.json({ id: "provider-email-id" }));
  rpc.mockResolvedValue({ error: null });
  const select = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi
      .fn()
      .mockResolvedValue({ data: { number: "INV-00001", payload: doc } }),
  };
  context.workspace.mockResolvedValue({
    workspace: { id: "ws" },
    role: "editor",
    db: { from: () => select, rpc },
  });
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("requires explicit provider activation", async () => {
  vi.stubEnv("RESEND_ENABLED", "false");
  expect(await emailDocument(id)).toHaveProperty("error");
  expect(sent).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});
it("uses the issued snapshot and sends identical requests on repeat attempts", async () => {
  expect(await emailDocument(id)).toEqual({});
  expect(await emailDocument(id)).toEqual({});
  const [, request] = sent.mock.calls[0];
  expect(request.redirect).toBe("error");
  expect(request.headers["Idempotency-Key"]).toBe("fakturas-" + id);
  const body = JSON.parse(request.body);
  expect(body.to).toEqual(["client@example.org"]);
  expect(
    Buffer.from(body.attachments[0].content, "base64")
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");
  expect(sent.mock.calls[1][1].body).toEqual(request.body);
  expect(rpc.mock.calls.map((call) => call[0])).toEqual([
    "begin_document_delivery",
    "set_document_status",
    "begin_document_delivery",
    "set_document_status",
  ]);
});
it("keeps the issued status on provider rejection", async () => {
  sent.mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));
  expect(await emailDocument(id)).toHaveProperty("error");
  expect(rpc.mock.calls.map((call) => call[0])).toEqual([
    "begin_document_delivery",
  ]);
});
it("keeps the issued status when a successful response has no receipt", async () => {
  sent.mockResolvedValueOnce(Response.json({}));
  expect(await emailDocument(id)).toHaveProperty("error");
  expect(rpc.mock.calls.map((call) => call[0])).toEqual(["begin_document_delivery"]);
});
it("denies a viewer before contacting the provider or reserving delivery", async () => {
  context.workspace.mockResolvedValueOnce({ workspace: { id: "ws" }, role: "viewer" });
  expect(await emailDocument(id)).toHaveProperty("error");
  expect(rpc).not.toHaveBeenCalled();
  expect(sent).not.toHaveBeenCalled();
});
