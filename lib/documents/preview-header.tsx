"use client";

import { useLayoutEffect, useRef } from "react";
import { compactPlatformMark, templateHeader, visibleHeaderBoxes, headerPalette, issuerInitials, type HeaderFace } from "./template-header";
import type { Draft } from "./model";

type Props = {
  template: string;
  accent: string;
  mode: Draft["mode"];
  rtl: boolean;
  title: string;
  seller: string;
  number: string;
  logo?: string;
  imprint: string;
};

const faces: Record<HeaderFace, string> = {
  sans: '"DejaVu Sans", Arial, sans-serif',
  bold: 'Helvetica, Arial, sans-serif',
  serif: '"Times New Roman", "DejaVu Serif", serif',
  mono: '"Courier New", "DejaVu Sans Mono", monospace',
};

function MastheadText({slot, text, rtl, color}: {
  slot: ReturnType<typeof templateHeader>["texts"][number];
  text:string;
  rtl:boolean;
  color:string;
}) {
  const ref = useRef<SVGTextElement>(null);
  const simpleFace = rtl || /[^\u0020-\u024f]/u.test(text);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.setAttribute("font-size", String(slot.size));
    const width = node.getComputedTextLength();
    if (width > slot.maxWidth) node.setAttribute("font-size", String(slot.size * slot.maxWidth / width));
  }, [text, slot]);
  return <text ref={ref} x={rtl ? 595 - slot.x : slot.x} y={slot.y} direction={rtl?"rtl":"ltr"}
    textAnchor={slot.align==="center"?"middle":slot.align} fontFamily={simpleFace?faces.sans:faces[slot.face]}
    fontWeight={simpleFace || slot.face==="sans"?400:700} fontSize={slot.size} fill={color}>
    {text}
  </text>;
}

export function PreviewHeader({template, accent, mode, rtl, title, seller, number, logo, imprint}: Props) {
  const plan = templateHeader(template);
  const colors = headerPalette(accent, mode);
  const values = {title, seller, number};
  const x = (left:number,width:number) => rtl ? 595-left-width : left;
  const brand=plan.brand;
  const mark=brand ?? compactPlatformMark;
  const padX=brand?8:0, padY=brand?6:0;
  const slot=plan.logo;
  return <header className="print-masthead">
    <h2 className="print-sr-only">{title}</h2>
    <span className="print-sr-only">{seller} · {number}</span>
    <svg className="print-masthead-art" aria-hidden="true" viewBox={`0 0 595 ${plan.height}`}>
      {visibleHeaderBoxes(plan,mode).map((box,i)=><rect key={i} x={x(box.x,box.width)} y={box.y}
        width={box.width} height={box.height} fill={colors.fill[box.fill]}/>)}
      <image className="print-platform-mark" href="/brand/fakturas-mark.png" x={x(mark.x,mark.width)}
        y={mark.y} width={mark.width} height={mark.height} preserveAspectRatio="xMidYMid meet"/>
      {brand && <>
        <text x={x(brand.x+41,0)} y={brand.y+24} textAnchor={rtl?"end":"start"} direction="ltr" fontFamily={faces.bold}
          fontSize="17" fontWeight="700" fill={colors.text.ink}>FAKTURAS</text>
        <text x={x(555,0)} y="61" textAnchor="end" direction={rtl?"rtl":"ltr"} fontFamily={faces.sans}
          fontSize="8" fill={colors.text.ink}>{imprint}</text>
        <rect x={x(slot.x,slot.width)} y={slot.y} width={slot.width} height={slot.height}
          fill={mode==="eco"?"none":mode==="dark"?"#161616":"#f8f8f7"} stroke={colors.fill.rule} strokeWidth=".55"/>
        {!logo && seller.trim() && <text className="print-issuer-initials" x={x(slot.x+slot.width/2,0)} y={slot.y+slot.height/2+23/3}
          textAnchor="middle" fontFamily={faces.sans} fontSize="23" fill={colors.text.accent}>{issuerInitials(seller)}</text>}
      </>}
      {plan.texts.map(slot=><MastheadText key={slot.role} rtl={rtl} slot={slot} color={colors.text[slot.color]} text={values[slot.role]}/>)}
      {logo?.startsWith("data:image/png;base64,") && <image className="print-company-logo" href={logo}
        x={x(slot.x,slot.width)+padX} y={slot.y+padY} width={slot.width-2*padX} height={slot.height-2*padY} preserveAspectRatio="xMidYMid meet"/>}
    </svg>
  </header>;
}
