import {notFound} from "next/navigation";
import {trustEnabled} from "@/lib/trust/gateway";
import {Verification} from "./verification";
export const dynamic="force-dynamic";
export const metadata={title:"FAKTURAS · Document verification",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default function Page(){if(!trustEnabled())notFound();return <Verification/>;}
