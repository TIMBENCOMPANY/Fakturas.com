"use client";

import { useLayoutEffect, useRef } from "react";
import { templateHeader, visibleHeaderBoxes, headerPalette, type HeaderFace } from "./template-header";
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

export function PreviewHeader({template, accent, mode, rtl, title, seller, number, logo}: Props) {
  const plan = templateHeader(template);
  const colors = headerPalette(accent, mode);
  const values = {title, seller, number};
  const x = (left:number,width:number) => rtl ? 595-left-width : left;
  return <header className="print-masthead">
    <h2 className="print-sr-only">{title}</h2>
    <span className="print-sr-only">{seller} · {number}</span>
    <svg className="print-masthead-art" aria-hidden="true" viewBox={`0 0 595 ${plan.height}`}>
      {visibleHeaderBoxes(plan,mode).map((box,i)=><rect key={i} x={x(box.x,box.width)} y={box.y}
        width={box.width} height={box.height} fill={colors.fill[box.fill]}/>)}
      {plan.texts.map(slot=><MastheadText key={slot.role} rtl={rtl} slot={slot} color={colors.text[slot.color]} text={values[slot.role]}/>)}
      {logo?.startsWith("data:image/png;base64,") && <image className="print-company-logo" href={logo}
        x={x(plan.logo.x,plan.logo.width)} y={plan.logo.y} width={plan.logo.width} height={plan.logo.height} preserveAspectRatio="xMidYMid meet"/>}
    </svg>
  </header>;
}
