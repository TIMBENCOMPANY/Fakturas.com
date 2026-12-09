import {useState} from "react";
import type {Draft} from "./model";
import type {DocumentLanguage} from "./language";
import {editorLabels} from "./editor-labels";
import {deviceDraftKey, readDeviceDraft, prepareLogo} from "./device-draft";

type Props = {draft:Draft; lang:DocumentLanguage; busy:boolean};
export function DeviceDraft({draft,lang,busy,restore}:Props & {restore:(d:Draft)=>void}) {
  const l=editorLabels(lang);
  const [message,setMessage]=useState<"saved"|"restored"|"deleted"|"missing"|"storageError">();
  function access(action:"save"|"restore"|"remove") {
    try {
      if(action==="save"){
        const raw=JSON.stringify({version:1,draft});
        readDeviceDraft(raw);
        localStorage.setItem(deviceDraftKey,raw);
        setMessage("saved");
      } else if(action==="restore"){
        const raw=localStorage.getItem(deviceDraftKey);
        if(raw===null){setMessage("missing");return;}
        restore(readDeviceDraft(raw));
        setMessage("restored");
      } else {
        localStorage.removeItem(deviceDraftKey);
        setMessage("deleted");
      }
    }catch{setMessage("storageError");}
  }
  return <details className="doc-options"><summary>{l("device")}</summary>
    <p>{l("privacy")}</p>
    <div className="doc-toolbar">{(["save","restore","remove"] as const).map(action=>
      <button type="button" key={action} disabled={busy} onClick={()=>access(action)}>{l(action)}</button>)}</div>
    <span role="status">{message && l(message)}</span>
  </details>;
}

export function Appearance({draft,lang,busy,field,pending}:Props & {
  field:<K extends keyof Draft>(k:K,v:Draft[K])=>void; pending:(b:boolean)=>void;
}){
  const l=editorLabels(lang);
  const [error,setError]=useState(false);
  return <details className="doc-options"><summary>{l("settings")}</summary>
    <fieldset className="doc-fields" disabled={busy}><legend className="sr-only">{l("settings")}</legend>
      <label>{l("mode")}<select value={draft.mode||"light"} onChange={e=>field("mode",e.target.value as Draft["mode"])}>
        {(["light","dark","eco"] as const).map(mode=><option key={mode} value={mode}>{l(mode)}</option>)}</select></label>
      <label>{l(draft.logo ? "replaceLogo" : "logo")}<input type="file" accept="image/png,image/jpeg"
        aria-describedby="issuer-logo-help" aria-invalid={error || undefined} onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";if(!file)return;
        pending(true);setError(false);
        try {field("logo",await prepareLogo(file));}catch{setError(true);}finally{pending(false);}
      }}/></label>
      <small id="issuer-logo-help">{l("logoHelp")}</small>
      {draft.logo && <button type="button" onClick={()=>{field("logo",undefined);setError(false);}}>{l("removeLogo")}</button>}
      {error && <p role="alert">{l("logoError")}</p>}
      <label>{l("signature")}<input maxLength={100} value={draft.signature??""} onChange={e=>field("signature",e.target.value)}/></label>
      <label>{l("qr")}<input type="url" dir="ltr" pattern="https://.+" placeholder="https://" maxLength={240} value={draft.qrUrl??""} onChange={e=>field("qrUrl",e.target.value||undefined)}/></label>
      <label>{l("payment")}<textarea maxLength={600} value={draft.paymentDetails??""} onChange={e=>field("paymentDetails",e.target.value)}/></label>
    </fieldset>
  </details>;
}
