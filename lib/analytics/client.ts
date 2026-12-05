"use client";
import {consentKey, isPublicEvent, storedChoice, type PublicEvent} from "./events";

let receiver: ((name: PublicEvent) => void) | undefined;

// Only the public layout installs a receiver. There is no pre-consent queue.
export function countPublicEvent(name: PublicEvent): boolean {
  if (!isPublicEvent(name) || !receiver) return false;
  try {
    if (storedChoice(window.localStorage) !== "granted" ||
        (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl) return false;
    receiver(name);
    return true;
  } catch {
    return false;
  }
}

export function startPublicMeasurement() {
  const selectionKey = "fakturas:template-selection-time";
  let frame: HTMLIFrameElement | undefined;
  function rememberTemplateSelection(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!(e.target instanceof Element) || !e.target.closest("a[data-select-template]")) return;
    try {
      if (storedChoice(window.localStorage) === "granted") window.sessionStorage.setItem(selectionKey,String(Date.now()));
    } catch { /* Storage is optional. */ }
  }
  let port: MessagePort | undefined;
  let pending: PublicEvent[] = [];
  function stop() {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener("pagehide", stop);
    document.removeEventListener("click", rememberTemplateSelection, true);
    receiver = undefined;
    port?.close();
    frame?.remove();
    pending = [];
  }
  function storageChanged(event: StorageEvent) {
    if ((event.key === consentKey || event.key === null) && storedChoice(window.localStorage) !== "granted") stop();
  }
  receiver = name => {
    if (port) { port.postMessage(name); return; }
    if (pending.length < 32) pending.push(name);
    if (frame) return;
    frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "FAKTURAS Analytics";
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts");
    frame.src = "/metrics-frame";
    frame.onload = () => {
      if (!frame?.isConnected || !frame.contentWindow || storedChoice(window.localStorage) !== "granted") return;
      const channel = new MessageChannel();
      port = channel.port1;
      // A sandboxed document has an opaque origin. Pin the recipient to this
      // exact frame and transfer a private channel that only carries fixed names.
      frame.contentWindow.postMessage("fakturas-measurement", "*", [channel.port2]);
      for (const event of pending) port.postMessage(event);
      pending = [];
    };
    document.body.appendChild(frame);
  };
  document.addEventListener("click", rememberTemplateSelection, true);
  // Template-detail links cross a root layout. Record the selection only
  // once the editor opens. The transient marker contains only its expiry time.
  if (window.location.pathname === "/generator") {
    try {
      const selected = Number(window.sessionStorage.getItem(selectionKey));
      window.sessionStorage.removeItem(selectionKey);
      const age = Date.now() - selected;
      if (selected > 0 && age >= 0 && age < 30000) countPublicEvent("template_selected");
    } catch { /* Storage is optional. */ }
  }
  window.addEventListener("storage", storageChanged);
  window.addEventListener("pagehide", stop);
  return stop;
}
