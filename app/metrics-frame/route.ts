import {publicAnalyticsEnabled} from "@/lib/analytics/enabled";
import {randomBytes} from "node:crypto";
import {publicEvents} from "@/lib/analytics/events";

export const dynamic = "force-dynamic";
export function GET() {
  if (!publicAnalyticsEnabled()) {
    return new Response(null, {status:404, headers:{"Cache-Control":"no-store"}});
  }
  const nonce = randomBytes(20).toString("base64");
  const destinations = "https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://region1.analytics.google.com";
  // No source URL, invoice state, DOM, persistent cookies or user identifiers
  // are passed by the editor. Direct navigation cannot initialize the container.
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>FAKTURAS</title></head><body><script nonce="${nonce}">
addEventListener("message", function receive(e) {
  if (window.parent === window || e.source !== window.parent || e.origin !== location.origin ||
      e.data !== "fakturas-measurement" || e.ports.length !== 1) return;
  removeEventListener("message", receive);
  const allowed = ${JSON.stringify(publicEvents)};
  const layer = window.dataLayer = [];
  function gtag(){ layer.push(arguments); }
  gtag("consent", "default", {analytics_storage:"granted", ad_storage:"denied", ad_user_data:"denied", ad_personalization:"denied", personalization_storage:"denied"});
  gtag("set", {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, page_location:"https://fakturas.com/", page_referrer:"", page_title:"FAKTURAS"});
  layer.push({"gtm.start":Date.now(),event:"gtm.js"});
  e.ports[0].onmessage = function(message) {
    if (allowed.includes(message.data)) layer.push({event:message.data});
  };
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-N486WRQX";
  document.head.appendChild(script);
});
</script></body></html>`;
  return new Response(html, {headers:{
    "Content-Type":"text/html; charset=utf-8",
    "Cache-Control":"no-store",
    "Referrer-Policy":"no-referrer",
    "X-Robots-Tag":"noindex, nofollow",
    "Content-Security-Policy": `sandbox allow-scripts; default-src 'none'; script-src 'nonce-${nonce}' https://www.googletagmanager.com; connect-src https://www.googletagmanager.com ${destinations}; img-src ${destinations}; frame-ancestors 'self'; base-uri 'none'; form-action 'none'`,
  }});
}
