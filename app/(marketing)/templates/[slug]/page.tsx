import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { templates, Sheet } from "../../template-library";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.id }));
}
async function findTemplate({ params }: Props) {
  const { slug } = await params;
  return templates.find((t) => t.id === slug) ?? notFound();
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const template = await findTemplate(props);
  return {
    title: `${template.name} invoice template`,
    description: template.description,
    alternates: { canonical: `https://fakturas.com/templates/${template.id}` },
  };
}
export default async function TemplateDetail(props: Props) {
  const template = await findTemplate(props);
  return (
    <section className="mk-wrap mk-interior">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
        "@context":"https://schema.org", "@type":"BreadcrumbList", itemListElement:[
          { "@type":"ListItem", position:1, name:"FAKTURAS", item:"https://fakturas.com/" },
          { "@type":"ListItem", position:2, name:"Invoice templates", item:"https://fakturas.com/templates" },
          { "@type":"ListItem", position:3, name:template.name+" invoice template", item:"https://fakturas.com/templates/"+template.id }
        ]
      })}}/>
      <Link className="mk-back" href="/templates">
        <ArrowLeft /> All templates
      </Link>
      <div className="mk-detail">
        <div>
          <div className="mk-kicker">
            <i /> INVOICE TEMPLATE
          </div>
          <h1>
            {template.name}
            <em>.</em>
          </h1>
          <p>{template.description}</p>
          <Link className="mk-btn" href={`/generator?template=${template.id}`}>
            Use this template <ArrowRight size={17} />
          </Link>
        </div>
        <Sheet template={template} />
      </div>
    </section>
  );
}
