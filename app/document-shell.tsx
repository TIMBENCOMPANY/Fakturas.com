import {publicAnalyticsEnabled} from "@/lib/analytics/enabled";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import {AnalyticsChoice} from "./analytics-choice";
import {documentLanguage} from "@/lib/documents/language";

const body = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  preload: false,
  weight: "100 900",
  display: "optional",
});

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
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={body.variable}>
      <head>
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous"
          href={locale === "ar"
            ? "/brand/fonts/plex-arabic/ibm-plex-sans-arabic-arabic-600-normal.woff2"
            : "/brand/fonts/manrope/manrope-latin-wght-normal.woff2"} />
      </head>
      <body>{children}{publicTools && publicAnalyticsEnabled() && <AnalyticsChoice lang={documentLanguage(locale)}/>}</body>
    </html>
  );
}
