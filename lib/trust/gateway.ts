import "server-only";

export const trustEnabled = () => process.env.FAKTURAS_TRUST_ENABLED === "true";

// JWTs for two dedicated PostgREST roles. Neither has table grants.
export async function trustRpc(name:"check_invoice_seal"|"admit_invoice_lookup"|"register_invoice_artifact", args:Record<string,unknown>) {
  const origin=process.env.FAKTURAS_TRUST_DB_ORIGIN;
  const key=process.env.FAKTURAS_TRUST_PUBLISHABLE_KEY;
  const jwt=name==="register_invoice_artifact"?process.env.FAKTURAS_TRUST_RENDER_JWT:process.env.FAKTURAS_TRUST_LOOKUP_JWT;
  if(!trustEnabled() || !origin || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin) || !key || !jwt) throw Error("Trust gateway unavailable");
  const response=await fetch(origin+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+jwt,"Content-Type":"application/json"},body:JSON.stringify(args),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)});
  if(!response.ok) throw Error("Trust gateway unavailable");
  return name==="register_invoice_artifact"?undefined:response.json();
}
