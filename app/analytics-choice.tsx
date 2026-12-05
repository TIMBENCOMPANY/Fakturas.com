"use client";

import {useEffect, useRef, useState} from "react";
import {startPublicMeasurement} from "@/lib/analytics/client";
import {consentKey, storedChoice, saveChoice, type Choice} from "@/lib/analytics/events";
import {publicPath, type PublicLanguage} from "@/lib/i18n/public-site";

const labels = {
  en:["Usage analytics","Allow Google Analytics to count invoice creation, PDF downloads, template choices and calculator use. Your invoice contents are excluded. Your choice lasts 180 days and can be changed here.","Allow","Decline","On","Off","Privacy notice","Your browser could not save this choice."],
  fr:["Mesure d’audience","Autorisez Google Analytics à compter les créations de factures, téléchargements de PDF, choix de modèles et utilisations des calculateurs. Le contenu des factures est exclu. Votre choix est modifiable ici pendant 180 jours.","Autoriser","Refuser","Activée","Désactivée","Confidentialité","Votre navigateur n’a pas pu enregistrer ce choix."],
  es:["Analítica de uso","Permite que Google Analytics cuente facturas creadas, descargas de PDF, selecciones de plantillas y usos de las calculadoras. Se excluye el contenido de las facturas. Puedes cambiar tu elección aquí durante 180 días.","Permitir","Rechazar","Activada","Desactivada","Privacidad","El navegador no pudo guardar tu elección."],
  de:["Nutzungsanalyse","Google Analytics darf erstellte Rechnungen, PDF-Downloads, Vorlagenauswahl und Rechnernutzung zählen. Rechnungsinhalte sind ausgeschlossen. Deine Auswahl gilt 180 Tage und lässt sich hier ändern.","Erlauben","Ablehnen","An","Aus","Datenschutz","Dein Browser konnte die Auswahl nicht speichern."],
  ar:["إحصاءات الاستخدام","اسمح لخدمة Google Analytics بإحصاء إنشاء الفواتير وتنزيل ملفات PDF واختيار القوالب واستخدام الحاسبات. تُستبعد محتويات الفواتير. يسري اختيارك لمدة 180 يومًا ويمكن تغييره هنا.","السماح","الرفض","مفعّلة","غير مفعّلة","الخصوصية","تعذّر على المتصفح حفظ اختيارك."],
} as const;

export function AnalyticsChoice({lang}:{lang:PublicLanguage}) {
  const [choice,setChoice] = useState<Choice|null>(null);
  const suspended = useRef(false);
  const [unavailable,setUnavailable] = useState(false);
  const [name,notice,accept,decline,on,off,privacy,error] = labels[lang];
  useEffect(() => {
    let stop: (()=>void) | undefined;
    function sync() {
      stop?.();
      try {
        const blocked = (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl;
        const current = (blocked || suspended.current) ? "denied" : storedChoice(window.localStorage);
        setChoice(current);
        if (current === "granted") stop = startPublicMeasurement();
      } catch { setChoice(null); }
    }
    function fromStorage(e:StorageEvent) { if (e.key === null || e.key === consentKey) sync(); }
    sync();
    window.addEventListener("fakturas:consent", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", fromStorage);
    return () => {
      stop?.();
      window.removeEventListener("fakturas:consent", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", fromStorage);
    };
  }, []);
  function choose(next:Choice) {
    try {
      saveChoice(window.localStorage,next);
      suspended.current = false;
      setUnavailable(false);
      window.dispatchEvent(new Event("fakturas:consent"));
    } catch {
      suspended.current = true;
      setUnavailable(true);
      window.dispatchEvent(new Event("fakturas:consent"));
    }
  }
  return <section className="analytics-choice" aria-label={name}>
    <details><summary>{name} · {choice === "granted" ? on : off}</summary>
      <p>{notice} <a href={publicPath(lang,"/privacy")}>{privacy}</a></p>
      <button type="button" aria-pressed={choice==="granted"} onClick={()=>choose("granted")}>{accept}</button>
      <button type="button" aria-pressed={choice==="denied"} onClick={()=>choose("denied")}>{decline}</button>
      {unavailable && <p role="status">{error}</p>}
    </details>
  </section>;
}
