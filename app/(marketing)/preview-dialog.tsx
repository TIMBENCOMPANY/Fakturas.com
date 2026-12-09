"use client";

import { useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowsOut } from "@phosphor-icons/react/dist/ssr/ArrowsOut";
import { MagnifyingGlassPlus } from "@phosphor-icons/react/dist/ssr/MagnifyingGlassPlus";
import { MagnifyingGlassMinus } from "@phosphor-icons/react/dist/ssr/MagnifyingGlassMinus";
import { X } from "@phosphor-icons/react/dist/ssr/X";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import type { PublicLanguage } from "@/lib/i18n/public-site";
import { SampleImage, previewModes, type PreviewMode } from "./template-sample";

type Props = {
  lang: PublicLanguage; id: string; title: string; description: string; accent: string;
  modes: readonly string[]; generatorHref: string; initialMode: PreviewMode;
  labels: { mode: string; close: string; zoom: string; fit: string; paper: string; preview: string; select: string };
};

export function PreviewDialog({lang,id,title,description,accent,modes,labels,generatorHref,initialMode}: Props) {
  const [mode, setMode] = useState<PreviewMode>(initialMode);
  const [zoom, setZoom] = useState(false);
  const [opened, setOpened] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const radioGroup = useId();
  const titleId = useId();
  const currentMode = modes[previewModes.indexOf(mode)];
  const href = mode === "light" && initialMode === "light" ? generatorHref : generatorHref + "&mode=" + mode;

  function open() {
    setZoom(false);
    setOpened(true);
    dialog.current?.showModal();
  }

  return <div className="plate-detail" style={{"--plate-ink":accent} as CSSProperties}>
    <div className="plate-detail-info">
      <h1>{title}</h1><p>{description}</p>
      <dl className="plate-spec"><dt>{labels.paper}</dt><dd dir="ltr">A4 · PDF</dd></dl>
      <fieldset className="plate-modes">
        <legend>{labels.mode}</legend>
        <div>{previewModes.map((value, index) => <label key={value}>
          <input type="radio" name={radioGroup} value={value} checked={mode === value}
            onChange={()=>setMode(value)} data-preview-mode={value}/>
          <span>{modes[index]}</span>
        </label>)}</div>
      </fieldset>
      <Link prefetch={false} data-select-template="" className="mk-btn" href={href}>
        {labels.select}<ArrowRight size={17} aria-hidden="true"/>
      </Link>
    </div>
    <figure className="plate-proof">
      <div className="mk-mat plate-mat"><SampleImage lang={lang} id={id} mode={mode}
        alt={`${title} · ${currentMode}. ${description}`} eager/></div>
      <figcaption><span dir="ltr">A4 · PDF</span>
        <button type="button" onClick={open} aria-haspopup="dialog">
          <ArrowsOut size={18} aria-hidden="true"/>{labels.preview}
        </button>
      </figcaption>
    </figure>
    <dialog ref={dialog} className="plate-dialog" aria-labelledby={titleId}
      onClick={e=>{if(e.target===e.currentTarget) dialog.current?.close();}}
      onClose={()=>setOpened(false)}>
      <div className="plate-viewer">
        <header><strong id={titleId}>{title} · {currentMode}</strong><div>
          <button type="button" aria-label={zoom ? labels.fit : labels.zoom} aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>
            {zoom ? <MagnifyingGlassMinus aria-hidden="true" size={21}/> : <MagnifyingGlassPlus aria-hidden="true" size={21}/>}
          </button>
          <button type="button" aria-label={labels.close} onClick={()=>dialog.current?.close()}><X size={22} aria-hidden="true"/></button>
        </div></header>
        <div className="plate-viewport" data-zoom={zoom}>
          {opened && <SampleImage id={id} lang={lang} mode={mode} alt={`${title} · ${currentMode}. ${description}`} eager/>}
        </div>
      </div>
    </dialog>
  </div>;
}
