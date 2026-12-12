import {publicAnalyticsEnabled} from "@/lib/analytics/enabled";
import type { Metadata } from "next";
import "./globals.css";
import {AnalyticsChoice} from "./analytics-choice";
import {documentLanguage} from "@/lib/documents/language";

export const siteMetadata: Metadata = {
  metadataBase: new URL("https://fakturas.com"),
  verification: process.env.FAKTURAS_GSC_VERIFICATION
    ? {google: process.env.FAKTURAS_GSC_VERIFICATION}
    : undefined,
  title: {
    default: "FAKTURAS — Invoicing, reimagined.",
    template: "%s | FAKTURAS",
  },
  description:
    "Create an invoice, calculate VAT and discounts, and download a PDF using one of 14 templates.",
};

export default function DocumentShell({
  children, locale = "en", publicTools = false,
}: {
  children: React.ReactNode;
  locale?: string;
  publicTools?: boolean;
}) {
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <head>
        <link rel="icon" type="image/png" sizes="128x128" href="/brand/fakturas-mark.png" />
        <link rel="apple-touch-icon" href="/brand/fakturas-mark.png" />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous"
          href={locale === "ar"
            ? "/brand/fonts/tajawal/tajawal-arabic-700-normal.woff2"
            : "/brand/fonts/saira-condensed/saira-condensed-latin-700-normal.woff2"} />
      </head>
      <body>{children}{publicTools && publicAnalyticsEnabled() && <AnalyticsChoice lang={documentLanguage(locale)}/>}</body>
    </html>
  );
}
