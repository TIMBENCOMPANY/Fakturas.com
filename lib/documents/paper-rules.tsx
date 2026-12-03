import {templateFor} from "./templates";

export function PaperRules({template}: {template: string}) {
  return <span aria-hidden="true" className="paper-rules">
    {templateFor(template).rules.map(([x,y,w,h]) =>
      <i key={x+"-"+y} style={{insetInlineStart:100*x/595+"%",top:100*y/842+"%",width:100*w/595+"%",height:100*h/842+"%"}}/>)}
  </span>;
}
