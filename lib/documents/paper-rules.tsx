import {templateFor} from "./templates";

export function PaperRules({template}: {template:string}) {
  return <span className="print-page-rules" aria-hidden="true">
    {templateFor(template).rules.map(([x,y,width,height],i)=><i key={i} style={{
      insetInlineStart:x/595*100+"%",width:width/595*100+"%",
      ...(y<421?{top:`calc(${y} * var(--pt))`}:{bottom:`calc(${842-y-height} * var(--pt))`}),
      height:height===842?"100%":`calc(${height} * var(--pt))`,
    }}/>)}
  </span>;
}
