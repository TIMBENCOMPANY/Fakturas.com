import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";

export const metadata: Metadata = {
  title: "Plans and pricing",
  description:
    "Compare FAKTURAS workspace plans and monthly document limits. Start with the Free plan and issue up to five invoices or quotes each month.",
  alternates: { canonical: "https://fakturas.com/pricing" },
};
const plans = [
  { name: "Free", limit: "5", audience: "For your first invoices and quotes." },
  { name: "Starter", limit: "50", audience: "For a steady roster of clients." },
  { name: "Pro", limit: "500", audience: "For a growing studio or agency." },
  {
    name: "Business",
    limit: "5,000",
    audience: "For higher-volume billing teams.",
  },
];
export default function Pricing() {
  return (
    <section className="mk-wrap mk-interior">
      <div className="mk-kicker">
        <i /> WORKSPACE PLANS
      </div>
      <h1>
        Plans &amp; <em>pricing.</em>
      </h1>
      <p>
        Start with a free workspace. Each invoice or quote you issue counts
        toward your monthly document allowance.
      </p>
      <div className="mk-plans">
        {plans.map((plan, i) => (
          <article key={plan.name} className="mk-plan">
            <h2>{plan.name}</h2>
            <p>{plan.audience}</p>
            <strong>{i === 0 ? "$0" : "Planned"}</strong>
            <ul>
              <li>{plan.limit} documents per month</li>
              <li>Invoice and quote builder</li>
              <li>Template library</li>
              <li>PDF export</li>
            </ul>
            {i === 0 ? (
              <Link className="mk-btn" href="/login">
                Start free <ArrowRight size={16} />
              </Link>
            ) : (
              <p>Pricing available at launch.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
