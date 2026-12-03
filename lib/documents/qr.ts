import qrcode from "qrcode-generator";
import { qrTarget } from "./document-style";

export function documentQr(value?: string) {
  const target = qrTarget(value);
  if (!target) return null;
  const code = qrcode(0,"M");
  code.addData(target, "Byte");
  code.make();
  const size = code.getModuleCount();
  const runs: {x:number;y:number;length:number}[] = [];
  for (let y=0; y<size; y++) {
    for (let x=0; x<size;) {
      if (!code.isDark(y,x)) { x++; continue; }
      const start=x++;
      while(x<size && code.isDark(y,x)) x++;
      runs.push({x:start+4,y:y+4,length:x-start});
    }
  }
  return {target,size:size+8,runs};
}
