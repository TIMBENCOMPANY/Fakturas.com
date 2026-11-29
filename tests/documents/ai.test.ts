import { beforeEach, afterEach, it, expect, vi } from "vitest";
const { workspace, rpc, fetcher } = vi.hoisted(() => ({
  workspace: vi.fn(),
  rpc: vi.fn(),
  fetcher: vi.fn(),
}));
vi.mock("@/lib/db/server", () => ({ requireWorkspace: workspace }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { generateSuggestions } from "@/app/_workspace/documents/new/ai-actions";
const example = { description: "Editing", quantity: "2", price: "12.50" };
function response(items: unknown) {
  return new Response(
    JSON.stringify({
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: JSON.stringify({ items }) }],
        },
      ],
    }),
  );
}
beforeEach(() => {
  vi.stubEnv("OPENAI_DRAFTS_ENABLED", "true");
  vi.stubEnv("OPENAI_API_KEY", "mock-only");
  vi.stubEnv("OPENAI_DRAFT_MODEL", "mock-only");
  workspace.mockResolvedValue({
    workspace: { id: "private-workspace", name: "Confidential Studio" },
    db: { rpc },
    role: "editor",
  });
  rpc.mockResolvedValue({ error: null });
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("makes no provider call without operator approval, permission and database quota", async () => {
  vi.stubEnv("OPENAI_DRAFTS_ENABLED", "false");
  expect(await generateSuggestions("Editing", "EUR")).toHaveProperty("error");
  vi.stubEnv("OPENAI_DRAFTS_ENABLED", "true");
  workspace.mockResolvedValueOnce({
    workspace: { id: "ws" },
    db: { rpc },
    role: "viewer",
  });
  expect(await generateSuggestions("Editing", "EUR")).toHaveProperty("error");
  rpc.mockResolvedValueOnce({
    error: { message: "Daily AI allowance reached" },
  });
  expect(await generateSuggestions("Editing", "EUR")).toHaveProperty("error");
  expect(fetcher).not.toHaveBeenCalled();
  expect(rpc).toHaveBeenCalledTimes(1);
});
it("sends only the entered text, requests structured results and returns editable items", async () => {
  fetcher.mockResolvedValue(response([example]));
  const result = await generateSuggestions(
    "Editing for two hours at 12.50",
    "EUR",
  );
  expect(result.items).toEqual([{ ...example, discount: "0", vat: "0" }]);
  const [url, init] = fetcher.mock.calls[0];
  expect(init.redirect).toBe("error");
  expect(url).toBe("https://api.openai.com/v1/responses");
  const sent = JSON.parse(init.body);
  expect(sent.input).toBe("Editing for two hours at 12.50");
  expect(init.body).not.toContain("Confidential Studio");
  expect(init.body).not.toContain("private-workspace");
  expect(sent.store).toBe(false);
  expect(sent.text.format.strict).toBe(true);
});
it("rejects unsuitable output and out-of-range user input", async () => {
  expect(await generateSuggestions("x".repeat(2001), "EUR")).toHaveProperty(
    "error",
  );
  expect(fetcher).not.toHaveBeenCalled();
  for (const rows of [
    [{ ...example, price: "-1" }],
    [{ ...example, description: "" }],
    Array(9).fill(example),
    [{ ...example, vat: "99" }],
  ]) {
    fetcher.mockResolvedValueOnce(response(rows));
    expect(await generateSuggestions("Editing", "EUR")).toHaveProperty("error");
  }
});
