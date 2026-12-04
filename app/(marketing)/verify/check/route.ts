import {trustEnabled,trustRpc} from "@/lib/trust/gateway";
import {createHmac} from "node:crypto";
import {isIP} from "node:net";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"};
export async function POST(req:Request){
  if(!trustEnabled()) return new Response(null,{status:404,headers});
  if(req.headers.get("origin")!==new URL(req.url).origin || req.headers.get("content-type")!=="application/json") return new Response(null,{status:403,headers});
  const reader=req.body?.getReader();
  if(!reader) return new Response(null,{status:400,headers});
  const chunks:Uint8Array[]=[];let size=0;
  try{
    while(true){
      const {value,done}=await reader.read();if(done)break;
      size+=value.length;
      if(size>512){await reader.cancel();return new Response(null,{status:413,headers});}
      chunks.push(value);
    }
    const {token,digest=null,reason=null}=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(typeof token!=="string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(token) ||
      !(digest===null || typeof digest==="string" && /^[a-f0-9]{64}$/.test(digest)) ||
      !(reason===null || ["impersonation","altered","payment_instructions"].includes(reason))) return new Response(null,{status:400,headers});
    try{
      const ip=process.env.VERCEL==="1"?req.headers.get("x-vercel-forwarded-for")?.trim():"127.0.0.1";
      const secret=process.env.FAKTURAS_TRUST_LIMIT_KEY;
      if(!ip || !isIP(ip) || !secret || secret.length<32) throw Error("Unavailable");
      const tag=createHmac("sha256",secret).update(ip).digest("hex");
      if(await trustRpc("admit_invoice_lookup",{tag})!==true) return new Response(null,{status:429,headers:{...headers,"Retry-After":"60"}});
      return Response.json(await trustRpc("check_invoice_seal",{token,file_hash:digest,report:reason}),{headers});
    }
    catch{return new Response(null,{status:503,headers});}
  }catch{return new Response(null,{status:400,headers});}
}
