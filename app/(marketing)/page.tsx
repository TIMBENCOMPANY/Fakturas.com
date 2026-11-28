import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { GlobeHemisphereWest } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereWest";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";
import { TrendUp } from "@phosphor-icons/react/dist/ssr/TrendUp";
import ProductPreview from "./product-preview";
import { TemplateCard, templates } from "./template-library";

export const metadata: Metadata = {
  title: { absolute: "FAKTURAS | Invoicing, reimagined." },
  description:
    "Create invoices, prepare quotes and track payments in a workspace designed for freelancers, agencies and small businesses.",
  alternates: { canonical: "https://fakturas.com/" },
};
const features = [
  {
    icon: FileText,
    title: "Invoice builder",
    body: "See each line and total update as you work.",
  },
  {
    icon: Stack,
    title: "Template library",
    body: "Choose a layout that fits your business.",
  },
  {
    icon: GlobeHemisphereWest,
    title: "Multi-currency",
    body: "Bill clients in their preferred currency.",
  },
  {
    icon: TrendUp,
    title: "Payment tracking",
    body: "See what’s paid and what’s outstanding.",
  },
];
const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://fakturas.com/#organization",
      name: "FAKTURAS",
      url: "https://fakturas.com/",
      logo: "https://fakturas.com/brand/fakturas-mark.png",
    },
    {
      "@type": "WebApplication",
      name: "FAKTURAS",
      url: "https://fakturas.com/",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      featureList: [
        "Invoice and quote creation",
        "Multi-currency invoicing",
        "VAT and discounts",
        "PDF export",
        "Payment tracking",
      ],
      publisher: { "@id": "https://fakturas.com/#organization" },
    },
  ],
};
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <section className="mk-hero">
        <div className="mk-wrap mk-hero-grid">
          <div className="mk-intro">
            <div className="mk-kicker">
              <i /> INTERNATIONAL INVOICING
            </div>
            <h1>
              Invoicing,
              <br />
              <em>reimagined.</em>
            </h1>
            <p>
              Create professional invoices, send them to clients, and track what
              you’re owed. All in one workspace.
            </p>
            <div className="mk-actions">
              <Link className="mk-btn" href="/login">
                Start free <ArrowRight size={17} weight="bold" />
              </Link>
              <Link className="mk-secondary" href="/generator">
                Try the invoice builder <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="mk-assurance">
              <Check size={15} weight="bold" /> No credit card required
            </div>
          </div>
          <ProductPreview />
        </div>
      </section>
      <section
        className="mk-features"
        id="product"
        aria-label="Product features"
      >
        <div className="mk-wrap mk-feature-grid">
          {features.map(({ icon: Icon, title, body }) => (
            <article key={title}>
              <Icon weight="duotone" size={25} />
              <h2>{title}</h2>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="mk-wrap mk-library">
        <div className="mk-sectionhead">
          <div>
            <div className="mk-kicker">
              <i /> TEMPLATE LIBRARY
            </div>
            <h2>
              Make every invoice <em>yours.</em>
            </h2>
          </div>
          <Link className="mk-secondary" href="/templates">
            View all templates <ArrowRight size={16} />
          </Link>
        </div>
        <div className="mk-cards">
          {templates.slice(0, 3).map((t) => (
            <TemplateCard key={t.id} template={t} />
          ))}
        </div>
      </section>
      <section
        className="mk-wrap mk-questions"
        aria-labelledby="invoice-questions"
      >
        <h2 id="invoice-questions">Before your first invoice</h2>
        <details>
          <summary>Can I download an invoice without an account?</summary>
          <p>
            Yes. Open the free invoice generator, enter your business and client
            details, add the work you’re billing for, then download the PDF. A
            workspace lets you save drafts, issue numbered invoices and track
            payment.
          </p>
        </details>
        <details>
          <summary>How are discounts and VAT calculated?</summary>
          <p>
            For each line, FAKTURAS multiplies quantity by unit price, subtracts
            the line discount and applies your VAT rate to the discounted
            amount. Each step rounds to the currency’s minor unit. Your
            workspace totals remain grouped by currency.
          </p>
        </details>
        <details>
          <summary>Can I turn a quote into an invoice?</summary>
          <p>
            Yes. Open an issued quote in your workspace and choose “Create
            invoice from quote.” Review the copied terms, set the dates and
            issue it with a new invoice number.
          </p>
        </details>
      </section>
    </>
  );
}
