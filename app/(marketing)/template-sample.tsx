import Image from "next/image";
import type { PublicLanguage } from "@/lib/i18n/public-site";

export const previewModes = ["light", "dark", "eco"] as const;
export type PreviewMode = (typeof previewModes)[number];

export function SampleImage({ id, lang, mode, alt, eager = false }: {
  id: string; lang: PublicLanguage; mode: PreviewMode; alt: string; eager?: boolean;
}) {
  return <Image className="mk-sheet template-sample" unoptimized
    src={`/templates/samples/${lang}/${id}-${mode}.webp`}
    alt={alt} width={595} height={842} loading={eager ? "eager" : "lazy"} />;
}
