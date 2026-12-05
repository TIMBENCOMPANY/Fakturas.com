import { expect, it } from "vitest";
import config from "../../scripts/gtm-public-tools.json";
import { publicEvents } from "@/lib/analytics/events";

it("routes the four public tool actions through one GA4 destination", () => {
  const version = config.containerVersion;
  expect(version.container.publicId).toBe("GTM-N486WRQX");
  expect(version.tag.map(tag => tag.type)).toEqual(["googtag", "gaawe"]);
  const [configuration, action] = version.tag;
  for (const tag of version.tag) {
    expect(tag.parameter.some(parameter => parameter.value === "G-NQ95J6SS1T")).toBe(true);
  }
  const settings = configuration.parameter.find(parameter => parameter.key === "configSettingsTable")?.list;
  expect(Object.fromEntries(settings!.map(entry => entry.map.map(parameter => parameter.value)))).toEqual({
    send_page_view: "false",
    page_location: "https://fakturas.com/",
    page_title: "FAKTURAS",
    page_referrer: "",
    allow_google_signals: "false",
    allow_ad_personalization_signals: "false",
  });
  expect(action.parameter.find(parameter => parameter.key === "eventName")?.value).toBe("{{Event}}");
  expect(version.trigger).toHaveLength(1);
  const [trigger] = version.trigger;
  expect(action.firingTriggerId).toEqual([trigger.triggerId]);
  expect(trigger.customEventFilter[0].parameter.find(parameter => parameter.key === "arg1")?.value)
    .toBe("^(" + publicEvents.join("|") + ")$");
});
