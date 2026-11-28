import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://fakturas.com"),
  title: {
    default: "FAKTURAS — Invoicing, reimagined.",
    template: "%s | FAKTURAS",
  },
  description:
    "Create invoices and quotes, manage clients and track payments in one workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
