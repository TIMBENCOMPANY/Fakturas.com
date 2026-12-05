import {afterEach, describe, expect, it, vi} from "vitest";
import {consentKey, isPublicEvent, publicEvents, saveChoice, storedChoice} from "@/lib/analytics/events";
import {GET} from "@/app/metrics-frame/route";
import {runInNewContext} from "node:vm";

afterEach(()=>vi.unstubAllEnvs());

function memoryStore(): Storage {
  const values = new Map<string,string>();
  return {
    get length(){return values.size;},
    clear:()=>values.clear(),
    key:index=>[...values.keys()][index] ?? null,
    getItem:key=>values.get(key) ?? null,
    setItem:(key,value)=>{values.set(key,value);},
    removeItem:key=>{values.delete(key);},
  };
}

describe("public measurement privacy",()=>{
  it("accepts only the four named operations and no payload",()=>{
    expect(publicEvents).toEqual(["invoice_created","pdf_download","template_selected","calculator_used"]);
    expect(isPublicEvent({event:"pdf_download",invoice:"test"})).toBe(false);
    expect(isPublicEvent("https://example.org/?name=test")).toBe(false);
  });

  it("defaults to no consent and fails closed for invalid, expired or inaccessible storage",()=>{
    const store=memoryStore();
    expect(storedChoice(store)).toBeNull();
    store.setItem(consentKey,"broken");
    expect(storedChoice(store)).toBeNull();
    saveChoice(store,"granted");
    expect(storedChoice(store)).toBe("granted");
    expect(storedChoice(store,Date.now()+181*86400000)).toBeNull();
    saveChoice(store,"denied");
    expect(storedChoice(store)).toBe("denied");
    expect(storedChoice({...store,getItem:()=>{throw Error("storage disabled");}})).toBeNull();
  });

  it("rejects disabled and preview requests",()=>{
    vi.stubEnv("FAKTURAS_PUBLIC_ANALYTICS_ENABLED","");
    expect(GET().status).toBe(404);
    vi.stubEnv("FAKTURAS_PUBLIC_ANALYTICS_ENABLED","true");
    vi.stubEnv("VERCEL_ENV","preview");
    expect(GET().status).toBe(404);
  });

  it("isolates the container, rejects unrelated senders and forwards names alone",async()=>{
    vi.stubEnv("FAKTURAS_PUBLIC_ANALYTICS_ENABLED","true");
    vi.stubEnv("VERCEL_ENV","production");
    const response=GET();
    expect(response.headers.get("Content-Security-Policy")).toContain("sandbox allow-scripts;");
    expect(response.headers.get("Content-Security-Policy")).not.toContain("allow-same-origin");
    expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
    const match=/<script nonce="[^"]+">([\s\S]+?)<\/script>/.exec(await response.text());
    expect(match).not.toBeNull();
    const parent={};
    const browser:{parent:unknown;dataLayer?:unknown[]}={parent};
    const created:{src?:string}[]=[];
    const listen=vi.fn();
    runInNewContext(match![1],{window:browser,location:{origin:"https://fakturas.com"},addEventListener:listen,removeEventListener:vi.fn(),
      document:{createElement:()=>({}),head:{appendChild:(element:{src?:string})=>created.push(element)}}});
    const onMessage=listen.mock.calls[0][1];
    const port={onmessage:vi.fn()};
    const handshake={data:"fakturas-measurement",source:parent,origin:"https://fakturas.com",ports:[port]};
    onMessage({...handshake,origin:"https://unrelated.example"});
    onMessage({...handshake,source:{}});
    expect(created).toHaveLength(0);
    onMessage(handshake);
    expect(created).toEqual([{async:true,src:"https://www.googletagmanager.com/gtm.js?id=GTM-N486WRQX"}]);
    const offset=browser.dataLayer!.length;
    port.onmessage({data:{event:"pdf_download",email:"private@example.test"}});
    port.onmessage({data:"invoice/123"});
    for(const data of publicEvents)port.onmessage({data});
    expect(browser.dataLayer!.slice(offset)).toEqual(publicEvents.map(event=>({event})));
  });
});
