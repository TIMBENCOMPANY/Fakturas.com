"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import type { PublicLanguage } from "@/lib/i18n/public-site";

const directions = {
  en: ["Previous templates", "Next templates"],
  fr: ["Modèles précédents", "Modèles suivants"],
  es: ["Plantillas anteriores", "Plantillas siguientes"],
  de: ["Vorherige Vorlagen", "Nächste Vorlagen"],
  ar: ["القوالب السابقة", "القوالب التالية"],
};

export function TemplateRail({children, lang, count}: {
  children: ReactNode; lang: PublicLanguage; count: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({first: 0, last: 0, total: 0});
  const rtl = lang === "ar";
  useEffect(() => {
    const rail = track.current!;
    const update = () => {
      const bounds = rail.getBoundingClientRect();
      const cards = Array.from(rail.children);
      const visible = cards.map((card,index) => {
        const box = card.getBoundingClientRect();
        return box.left >= bounds.left - 1 && box.right <= bounds.right + 1 ? index+1 : 0;
      }).filter(Boolean);
      if (!visible.length) return;
      const first=visible[0], last=visible[visible.length-1];
      setRange(old => old.first===first && old.last===last && old.total===cards.length
        ? old : {first,last,total:cards.length});
    };
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    rail.addEventListener("scroll",update,{passive:true});
    update();
    return () => {observer.disconnect(); rail.removeEventListener("scroll",update);};
  },[]);
  function move(index: number) {
    const rail=track.current!;
    const card=rail.children[Math.max(0,Math.min(index,rail.children.length-1))];
    const edge=rtl?"right":"left";
    rail.scrollBy({left:card.getBoundingClientRect()[edge]-rail.getBoundingClientRect()[edge]});
  }
  const number = new Intl.NumberFormat(lang);
  return <>
    <div className="rail-controls">
      <span>{count}</span>
      <span aria-live="polite" aria-atomic="true"><bdi dir="ltr">{range.first ?
        number.format(range.first)+(range.last===range.first?"":" – "+number.format(range.last))+" / "+number.format(range.total) : ""}</bdi></span>
      <button type="button" aria-label={directions[lang][0]} aria-controls="template-rail"
        disabled={range.first<=1} onClick={()=>move(range.first-2)}><ArrowLeft aria-hidden="true" size={20}/></button>
      <button type="button" aria-label={directions[lang][1]} aria-controls="template-rail"
        disabled={range.last===range.total} onClick={()=>move(range.first)}><ArrowRight aria-hidden="true" size={20}/></button>
    </div>
    <div ref={track} className="template-rail" id="template-rail" role="region"
      aria-labelledby="library-title" tabIndex={0} onKeyDown={event=>{
        if(event.target!==event.currentTarget)return;
        const targets:Record<string,number>={Home:0,End:range.total-1,
          ArrowLeft:rtl?range.first:range.first-2,ArrowRight:rtl?range.first-2:range.first};
        if(Object.hasOwn(targets,event.key)){event.preventDefault();move(targets[event.key]);}
      }}>{children}</div>
  </>;
}
