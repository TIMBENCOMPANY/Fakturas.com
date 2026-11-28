import { expect, it, vi } from "vitest";
import { onRequestError } from "../../instrumentation";

it("reports a server failure without request, customer or token values", () => {
  const write = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    onRequestError(
      Object.assign(new Error("private invoice contents"), { digest: "customer" }),
      { path: "/share/private-token", method: "GET", headers: { cookie: "private-session" } },
      { routerKind: "App Router", routePath: "/share/[token]", routeType: "route", revalidateReason: undefined },
    );
    expect(write).toHaveBeenCalledWith(JSON.stringify({
      event: "fakturas.request_error", area: "share", operation: "route",
    }));
  } finally {
    write.mockRestore();
  }
});
