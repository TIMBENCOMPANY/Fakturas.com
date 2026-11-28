import type { Instrumentation } from "next";

// routePath is the framework's route pattern. Only emit an allowlisted area,
// since requests, error messages and dynamic parameters may contain customer data.
export const onRequestError: Instrumentation.onRequestError = (_error, _request, context) => {
  const areas = ["workspace", "login", "onboarding", "auth", "generator", "share", "api"];
  const segment = context.routePath.split("/")[1];
  console.error(JSON.stringify({
    event: "fakturas.request_error",
    area: areas.includes(segment) ? segment : "public",
    operation: context.routeType,
  }));
};
