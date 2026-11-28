import type { Metadata } from "next";
import { templates, TemplateCard } from "../template-library";

export const metadata: Metadata = {
  title: "Invoice templates",
  description:
    "Browse twelve invoice templates for freelancers, agencies and small businesses. Pick a layout and customize your invoice in the builder.",
  alternates: { canonical: "https://fakturas.com/templates" },
};
export default function Templates() {
  return (
    <section className="mk-wrap mk-interior">
      <div className="mk-kicker">
        <i /> TEMPLATE LIBRARY
      </div>
      <h1>
        Invoice <em>templates.</em>
      </h1>
      <p>
        Choose a starting point. Make it yours with your business details, line
        items and currency.
      </p>
      <div className="mk-cards">
        {templates.map((t) => (
          <TemplateCard key={t.id} template={t} />
        ))}
      </div>
    </section>
  );
}
