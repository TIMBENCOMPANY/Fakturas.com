import {createHash} from "node:crypto";
import type {serverDb} from "@/lib/db/server";
import {renderPdf} from "@/lib/documents/pdf";
import type {Draft} from "@/lib/documents/model";

export async function issuedPdf(db:Awaited<ReturnType<typeof serverDb>>,workspace:string,id:string,document:{payload:Draft;number:string}) {
  if (process.env.FAKTURAS_TRUST_ENABLED!=="true") return renderPdf(document.payload,document.number);
  if(process.env.NEXT_PUBLIC_SUPABASE_URL!==process.env.FAKTURAS_TRUST_DB_ORIGIN) throw Error("Trust database environment mismatch");
  const {data:token,error}=await db.rpc("invoice_render_capability",{w:workspace,doc:id});
  if(error) throw Error("Trust record unavailable");
  if(!token) return renderPdf(document.payload,document.number);
  const pdf=await renderPdf(document.payload,document.number,String(token));
  const {trustRpc}=await import("./gateway");
  await trustRpc("register_invoice_artifact",{doc:id,token,file_hash:createHash("sha256").update(pdf).digest("hex")});
  return pdf;
}
