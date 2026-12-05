"use client";

import {useRef, type ReactNode} from "react";

export function NavDisclosure({className, label, trigger, children}: {
  className: string; label: string; trigger: ReactNode; children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  return <details ref={ref} name="site-menu" className={className}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}
    onKeyDown={event => {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    }}>
    <summary aria-label={label}>{trigger}</summary>{children}
  </details>;
}
