import Link from "next/link";
import {BrandMark} from "@/lib/documents/brand";
import { Editor } from "@/lib/documents/Editor";
import { emptyDraft } from "@/lib/documents/model";
import { templateFor } from "@/lib/documents/templates";
import "@/lib/documents/document.css";
export const metadata = {
  title: "Free invoice generator",
  description:
    "Create a professional invoice with VAT, discounts, a live preview and a downloadable PDF.",
  alternates: { canonical: "/generator" },
};
export const dynamic = "force-dynamic";
export default async function Generator({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const t = templateFor((await searchParams).template || "signature");
  return (
    <main className="doc-shell doc-public">
      <nav>
        <Link href="/" className="doc-brand"><BrandMark/> FAKTURAS</Link>
        <Link href="/login">Sign in</Link>
      </nav>
      <h1>Invoice generator</h1>
      <p>
        Build your invoice and download a PDF. Open a workspace to number, send
        and track it.
      </p>
      <Editor initial={{ ...emptyDraft(), template: t.id, accent: t.accent }} />
    </main>
  );
}
