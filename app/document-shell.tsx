import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const heading = localFont({
  src: "../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  variable: "--manrope",
  preload: false,
  weight: "200 800",
  display: "optional",
});

const body = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  preload: false,
  weight: "100 900",
  display: "optional",
});

export const siteMetadata: Metadata = {
  metadataBase: new URL("https://fakturas.com"),
  title: {
    default: "FAKTURAS — Invoicing, reimagined.",
    template: "%s | FAKTURAS",
  },
  description:
    "Create an invoice, calculate VAT and discounts, and download a PDF using one of 12 templates.",
};

export default function DocumentShell({
  children, locale = "en",
}: {
  children: React.ReactNode;
  locale?: string;
}) {
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={heading.variable + " " + body.variable}>
      <body>{children}</body>
    </html>
  );
}
