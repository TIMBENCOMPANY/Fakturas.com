import {afterEach,expect,it,vi} from "vitest";
import {checkVies} from "@/lib/trust/jurisdictions";
const gate=vi.hoisted(()=>({trustEnabled:vi.fn(),trustRpc:vi.fn()}));
vi.mock("@/lib/trust/gateway",()=>gate);
import {POST} from "@/app/(marketing)/verify/check/route";

afterEach(()=>{vi.resetAllMocks();vi.unstubAllEnvs();});
it("keeps VAT validation, a negative response, and an unavailable member state distinct",async()=>{
  const transport=vi.fn();
  for(const [value,result] of [[true,"valid"],[false,"invalid"]] as const){
    transport.mockResolvedValueOnce(Response.json({countryCode:"EL",vatNumber:"100",valid:value}));
    expect(await checkVies("GR","100",transport)).toBe(result);
  }
  transport.mockResolvedValueOnce(Response.json({valid:false,userError:"MS_UNAVAILABLE"}));
  expect(await checkVies("DE","100",transport)).toBe("unavailable");
  expect(await checkVies("SA","100",transport)).toBe("unsupported");
  expect(transport).toHaveBeenCalledTimes(3);
});
const url="https://fakturas.com/verify/check";
const token="facade00-1234-4abc-8bbb-000000000001";
const req=(body:string,origin="https://fakturas.com")=>new Request(url,{method:"POST",body,headers:{origin,"content-type":"application/json"}});
it("keeps lookup disabled and rejects foreign origins or oversized document submissions",async()=>{
  expect((await POST(req("{}"))).status).toBe(404);
  gate.trustEnabled.mockReturnValue(true);
  expect((await POST(req("{}","https://elsewhere.test"))).status).toBe(403);
  expect((await POST(req("x".repeat(513)))).status).toBe(413);
  expect((await POST(req('{"token":"INV-00001"}'))).status).toBe(400);
  expect(gate.trustRpc).not.toHaveBeenCalled();
});
it("returns no record when quota cannot be established and never forwards the raw IP",async()=>{
  gate.trustEnabled.mockReturnValue(true);
  vi.stubEnv("FAKTURAS_TRUST_LIMIT_KEY","a".repeat(32));
  vi.stubEnv("VERCEL","");
  gate.trustRpc.mockResolvedValueOnce(false);
  expect((await POST(req(JSON.stringify({token})))).status).toBe(429);
  expect(gate.trustRpc.mock.calls[0]).toEqual(["admit_invoice_lookup",{tag:expect.stringMatching(/^[a-f0-9]{64}$/)}]);
  gate.trustRpc.mockRejectedValueOnce(Error("offline"));
  expect((await POST(req(JSON.stringify({token})))).status).toBe(503);
  gate.trustRpc.mockResolvedValueOnce(true).mockResolvedValueOnce({issuer:"unavailable"});
  const res=await POST(req(JSON.stringify({token})));
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect(await res.json()).toEqual({issuer:"unavailable"});
});
