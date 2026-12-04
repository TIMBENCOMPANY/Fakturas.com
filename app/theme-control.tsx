"use client";
import {useEffect, useSyncExternalStore} from "react";
import {Sun} from "@phosphor-icons/react/dist/ssr/Sun";
import {Moon} from "@phosphor-icons/react/dist/ssr/Moon";

function subscribe(listener:()=>void) {
  window.addEventListener("fakturas-theme",listener);
  return ()=>window.removeEventListener("fakturas-theme",listener);
}
function isLight() {
  try {return (sessionStorage.getItem("fakturas.appearance") ?? document.documentElement.dataset.theme)==="light";}
  catch {return document.documentElement.dataset.theme==="light";}
}
export function ThemeControl({label}: {label:string}) {
  const light=useSyncExternalStore(subscribe,isLight,()=>false);
  useEffect(()=>{document.documentElement.dataset.theme=light?"light":"dark";},[light]);
  function toggle() {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { sessionStorage.setItem("fakturas.appearance",next); } catch {}
    window.dispatchEvent(new Event("fakturas-theme"));
  }
  return <button type="button" className="theme-toggle" aria-label={label} title={label} aria-pressed={light} onClick={toggle}>{light?<Moon size={19}/>:<Sun size={19}/>}</button>;
}
