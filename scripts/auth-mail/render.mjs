import { messages } from "./copy.mjs";

const languageOrder = ["fr", "es", "ar", "de", "en"];
const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function renderMail(kind, lang = "en", pilot = false) {
  if (!Object.hasOwn(messages, lang)) lang = "en";
  const [subject, heading, body, action, help] = messages[lang][kind].map(escape);
  let href = "{{ .ConfirmationURL }}";
  if (kind === "welcome") href = "{{ .SiteURL }}/login";
  if (pilot && (kind === "confirmation" || kind === "recovery")) {
    const type = kind === "confirmation" ? "invite" : "recovery";
    href = `{{ .SiteURL }}/account/accept#token_hash={{ .TokenHash }}&amp;type=${type}&amp;lang=${lang}`;
  }
  return { subject, html: `<!doctype html>
<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;background:#000;color:#fff;font-family:Arial,Tahoma,sans-serif">
<table role="presentation" width="100%" bgcolor="#000000" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;color:#fff;text-align:center">
<tr><td style="padding:24px 8px;border-bottom:1px solid #393939"><span dir="ltr" style="display:inline-block;color:#fff;font-size:22px;font-weight:bold;letter-spacing:1px"><img src="https://fakturas.com/brand/fakturas-mark.png" alt="" width="34" height="34" style="vertical-align:middle;border:0"> FAKTURAS</span></td></tr>
<tr><td style="padding:32px 16px 8px"><h1 style="margin:0;font-size:27px;line-height:1.4;color:#fff">${heading}</h1>
<p style="margin:16px 0;color:#ddd;font-size:17px;line-height:1.65">${body}</p>
${action ? `<a href="${href}" style="display:inline-block;background:#f5bb48;color:#000;padding:15px 24px;border-radius:6px;font-size:16px;line-height:1.5;font-weight:bold;text-decoration:none">${action}</a>` : ""}
<p style="margin:22px 0;color:#bcbcbc;font-size:15px;line-height:1.65">${help}</p></td></tr>
<tr><td style="border-top:1px solid #393939;padding:24px 8px;color:#f5bb48;font-size:15px;line-height:1.8"><span dir="ltr">Invoicing, reimagined.</span><br>
<a href="https://fakturas.com" style="color:#ccc">Fakturas.com</a><br>
<a href="mailto:contact@fakturas.com" dir="ltr" style="color:#ccc">contact@fakturas.com</a></td></tr>
</table></td></tr></table></body></html>` };
}

export function providerTemplate(kind, pilot = false, part = "html") {
  return languageOrder.map((lang, index) => {
    const condition = lang === "en" ? "{{ else }}" : `{{ ${index ? "else if" : "if"} eq (printf "%v" .Data.locale) "${lang}" }}`;
    return condition + renderMail(kind, lang, pilot)[part];
  }).join(part === "html" ? "\n" : "") + (part === "html" ? "{{ end }}\n" : "{{ end }}");
}
