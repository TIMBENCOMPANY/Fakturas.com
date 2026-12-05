"use client";
import {useEffect, useRef} from "react";
import {countPublicEvent} from "@/lib/analytics/client";

export function useCalculatorMeasurement(valid:boolean, tool:string) {
  const edited = useRef(false);
  const counted = useRef("");
  // A mounted calculator shows example results. Count only a completed user
  // edit producing a valid result, and at most once per calculator visit.
  useEffect(() => {
    if (!edited.current) return;
    edited.current = false;
    if (valid && counted.current !== tool && countPublicEvent("calculator_used")) counted.current = tool;
  });
  return () => { edited.current = true; };
}
