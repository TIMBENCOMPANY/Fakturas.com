"use client";
import {useRef} from "react";
import type {ReactNode} from "react";
export function PreviewDialog({label,title,close,children}:{label:string;title:string;close:string;children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null);
  return <><button className="preview-open" onClick={()=>dialog.current?.showModal()}>{label} ⤢</button>
    <dialog ref={dialog} className="sheet-dialog" aria-label={title} onClick={e=>{if(e.target===dialog.current) dialog.current?.close()}}>
      <div><header><strong>{title}</strong><form method="dialog"><button aria-label={close}>×</button></form></header>{children}</div>
    </dialog></>;
}
