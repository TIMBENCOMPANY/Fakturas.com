"use client";
import Link from "next/link";
import "./verify.css";
import {useRef,useState} from "react";
import {languages,type PublicLanguage} from "@/lib/i18n/public-site";
const words={
  en:["Verify an invoice","Open the QR link printed on the document. Choose the original PDF to compare its digital fingerprint. The file stays on your device.","Check document","Issuer and representative checked at issue","Verification revoked","Verification unavailable","PDF not compared","PDF matches the registered file","PDF does not match","Tax compliance has not been assessed. Payment has not been independently confirmed.","A credit note references this invoice.","Report a concern","Issuer impersonation","Altered document","Suspicious payment instructions","Report recorded","Original PDF (up to 20 MB)"],
  fr:["Vérifier une facture","Ouvrez le lien QR du document. Sélectionnez le PDF original pour comparer son empreinte numérique. Le fichier reste sur votre appareil.","Vérifier le document","Émetteur et mandat vérifiés à l’émission","Vérification révoquée","Vérification indisponible","PDF non comparé","Le PDF correspond au fichier enregistré","Le PDF ne correspond pas","La conformité fiscale n’a pas été évaluée. Le paiement n’a pas été confirmé indépendamment.","Un avoir fait référence à cette facture.","Signaler un problème","Usurpation d’identité","Document modifié","Instructions de paiement suspectes","Signalement enregistré","PDF original (20 Mo maximum)"],
  es:["Verificar una factura","Abre el enlace QR del documento. Selecciona el PDF original para comparar su huella digital. El archivo permanece en tu dispositivo.","Verificar documento","Emisor y representante verificados al emitir","Verificación revocada","Verificación no disponible","PDF sin comparar","El PDF coincide con el archivo registrado","El PDF no coincide","No se ha evaluado el cumplimiento fiscal ni se ha confirmado el pago de forma independiente.","Hay una nota de crédito asociada a esta factura.","Informar de un problema","Suplantación del emisor","Documento alterado","Instrucciones de pago sospechosas","Aviso registrado","PDF original (hasta 20 MB)"],
  ar:["التحقق من الفاتورة","افتح رابط رمز QR المطبوع على المستند واختر ملف PDF الأصلي لمقارنة بصمته الرقمية. يبقى الملف على جهازك.","تحقق من المستند","تم التحقق من المُصدر وممثله عند الإصدار","أُلغي التحقق","التحقق غير متاح","لم تتم مقارنة الملف","يطابق الملف النسخة المسجلة","لا يطابق الملف النسخة المسجلة","لم يُقيّم الامتثال الضريبي ولم يُؤكد الدفع بشكل مستقل.","يوجد إشعار دائن يشير إلى هذه الفاتورة.","الإبلاغ عن مشكلة","انتحال هوية المُصدر","مستند معدّل","تعليمات دفع مريبة","سُجل البلاغ","ملف PDF الأصلي (حتى 20 ميغابايت)"],
  de:["Rechnung prüfen","Öffne den QR-Link auf dem Dokument. Wähle die Original-PDF, um ihren digitalen Fingerabdruck zu vergleichen. Die Datei bleibt auf deinem Gerät.","Dokument prüfen","Aussteller und Vertretungsbefugnis bei Ausstellung geprüft","Verifizierung widerrufen","Verifizierung nicht verfügbar","PDF noch nicht verglichen","PDF entspricht der registrierten Datei","PDF stimmt nicht überein","Die steuerliche Konformität wurde nicht geprüft. Die Zahlung wurde nicht unabhängig bestätigt.","Ein Korrekturbeleg verweist auf diese Rechnung.","Verdacht melden","Identitätsmissbrauch","Verändertes Dokument","Verdächtige Zahlungsanweisung","Meldung erfasst","Original-PDF (bis 20 MB)"],
};
export function Verification(){
  const [lang,setLang]=useState<PublicLanguage>("en"), [status,setStatus]=useState<number[]>([]),[busy,setBusy]=useState(false);
  const file=useRef<HTMLInputElement>(null), reason=useRef<HTMLSelectElement>(null);
  const t=words[lang];
  async function check(report:boolean){
    if(busy)return;
    setBusy(true);setStatus([]);
    try{
      const token=location.hash.slice(1),pdf=file.current?.files?.[0];
      if(!token || (pdf && pdf.size>20*1024*1024))throw Error();
      const digest=pdf&&!report?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await pdf.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join(""):null;
      const res=await fetch("/verify/check",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,digest,reason:report?reason.current?.value:null})});
      if(!res.ok)throw Error();
      const result=await res.json();
      if(result.issuer==="unavailable")setStatus([5]);
      else if(result.issuer==="revoked")setStatus(report?[4,15]:[4]);
      else if(result.issuer==="checked_at_issue")setStatus([3,({matched:7,mismatch:8,unchecked:6}[result.integrity as string]??6),9,...(result.credited?[10]:[]),...(report?[15]:[])]);
      else throw Error();
    }catch{setStatus([5]);}finally{setBusy(false);}
  }
  return <main className="invoice-verifier" lang={lang} dir={lang==="ar"?"rtl":"ltr"} style={{maxWidth:"44rem",margin:"auto",padding:"3rem 1.25rem",lineHeight:1.7}}>
    <Link href="/">FAKTURAS</Link><select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value as PublicLanguage)}>{Object.entries(languages).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
    <h1>{t[0]}</h1><p>{t[1]}</p><p>{{
      en:"A QR code can be copied. A matching file fingerprint connects this verification record to your PDF.",
      fr:"Un code QR peut être copié. Une empreinte identique relie cette vérification à votre PDF.",
      es:"Un código QR se puede copiar. Una huella coincidente vincula este registro con tu PDF.",
      ar:"يمكن نسخ رمز QR. تطابق البصمة الرقمية هو ما يربط سجل التحقق بملفك.",
      de:"Ein QR-Code kann kopiert werden. Erst ein übereinstimmender Fingerabdruck verbindet diesen Prüfeintrag mit deiner PDF-Datei."
    }[lang]}</p><label>{t[16]} <input ref={file} type="file" accept="application/pdf" disabled={busy} onChange={()=>setStatus([])}/></label>
    <p><button disabled={busy} onClick={()=>check(false)}>{t[2]}</button></p>
    <div role="status">{status.map(n=><p key={n}>{t[n]}</p>)}</div>
    <details><summary>{t[11]}</summary><select ref={reason} aria-label={t[11]}>{["impersonation","altered","payment_instructions"].map((v,i)=><option key={v} value={v}>{t[i+12]}</option>)}</select>
    <button disabled={busy} onClick={()=>check(true)}>{t[11]}</button></details></main>;
}
