"use client";

import dynamic from "next/dynamic";

// The localized marketing route also serves pages which never render a calculator.
export const Calculator = dynamic(() => import("./calculator").then(module => module.Calculator));
export const BusinessCalculator = dynamic(() => import("./business-calculator").then(module => module.BusinessCalculator));
