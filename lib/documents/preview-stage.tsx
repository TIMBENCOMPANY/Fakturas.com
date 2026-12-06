"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { DocumentLanguage } from "./language";

const continuation = {
  en: "Continuous preview. The PDF divides this document into pages.",
  fr: "Aperçu continu. Le PDF répartit ce document sur plusieurs pages.",
  es: "Vista previa continua. El PDF divide este documento en páginas.",
  ar: "معاينة متصلة. يقسّم ملف PDF هذا المستند إلى صفحات.",
  de: "Fortlaufende Vorschau. Das PDF verteilt das Dokument auf mehrere Seiten.",
};

export function PreviewStage({children,lang}:{children:ReactNode;lang:DocumentLanguage}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const stage=ref.current;
    const paper=stage?.querySelector<HTMLElement>(".print-sheet");
    if(!stage || !paper) return;
    function measure() {
      if(!stage || !paper) return;
      const {width,height}=paper.getBoundingClientRect();
      const ratio=paper.dataset.paper==="Letter"?792/612:842/595;
      stage.toggleAttribute("data-continuous",height>width*ratio+1);
    }
    const observer=new ResizeObserver(measure);
    observer.observe(paper);
    measure();
    return ()=>observer.disconnect();
  },[]);
  return <div className="print-stage" ref={ref}>
    {children}
    <p className="print-overflow-note" lang={lang} dir={lang==="ar"?"rtl":"ltr"}>{continuation[lang]}</p>
  </div>;
}
