"use client";

import { useState } from "react";
import { PaperPlaneTilt } from "@phosphor-icons/react/dist/ssr/PaperPlaneTilt";
import { contactFormCopy } from "@/lib/i18n/contact-form";
import type { PublicLanguage } from "@/lib/i18n/public-site";

const fields = ["name", "email", "subject", "message"] as const;
type Field = typeof fields[number];

export function ContactFields({ lang }: { lang: PublicLanguage }) {
  const t = contactFormCopy[lang];
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  function validate(key: Field, input: HTMLInputElement | HTMLTextAreaElement) {
    const error = !input.value.trim() ? t.required : input.validity.typeMismatch ? t.invalidEmail : "";
    setErrors(previous => ({ ...previous, [key]: error }));
  }
  // Unowned, unnamed controls have no submit target, including before hydration.
  return <fieldset className="contact-fields" aria-labelledby="contact-form-title" aria-describedby="contact-delivery">
    {fields.map(key => {
      const id = "contact-" + key;
      const shared = {
        id, required: true, autoComplete: "off", "aria-invalid": !!errors[key],
        "aria-describedby": errors[key] ? id + "-error" : undefined,
        onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => validate(key, e.currentTarget),
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
          if (errors[key]) validate(key, e.currentTarget);
        },
      };
      return <div key={key} className={"contact-field contact-field-" + key}>
        <label htmlFor={id}>{t[key]}</label>
        {key === "message" ? <textarea {...shared} rows={5} maxLength={3000}/> :
          <input {...shared} type={key === "email" ? "email" : "text"} dir={key === "email" ? "ltr" : "auto"}
            maxLength={key === "email" ? 254 : 160}/>}
        {errors[key] && <span role="status" id={id + "-error"}>{errors[key]}</span>}
      </div>;
    })}
    <button type="button" disabled aria-describedby="contact-delivery"><PaperPlaneTilt size={16} aria-hidden="true"/>{t.send}</button>
  </fieldset>;
}
