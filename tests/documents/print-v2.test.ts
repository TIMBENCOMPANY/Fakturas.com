import {describe,it,expect} from "vitest";
import jsQR from "jsqr";
import {PDFDocument} from "pdf-lib";
import {documentQr} from "@/lib/documents/qr";
import {emptyDraft, emptyItem, validateDraft, type Draft} from "@/lib/documents/model";
import {documentTitle, qrTarget} from "@/lib/documents/document-style";
import {renderPdf} from "@/lib/documents/pdf";

const draft:Draft = {...emptyDraft(),seller:"Cedar Studio",client:"Quartz Design",items:[{...emptyItem(),description:"Drawing",price:"50"}]};
describe("optional invoice presentation",()=>{
  it("decodes a self-contained QR to its exact destination including the quiet zone",()=>{
    const target="https://example.com/facturé/42?reference=دفعة";
    const qr=documentQr(target)!;
    const scale=5, size=qr.size*scale;
    const pixels=new Uint8ClampedArray(size*size*4).fill(255);
    for(const run of qr.runs){
      expect(run.x).toBeGreaterThanOrEqual(4);
      for(let y=run.y*scale;y<(run.y+1)*scale;y++){
        for(let x=run.x*scale;x<(run.x+run.length)*scale;x++){
          const offset=(y*size+x)*4;
          pixels.fill(0,offset,offset+3);
        }
      }
    }
    expect(jsQR(pixels,size,size)?.data).toBe(new URL(target).href);
  });
  it("rejects unsupported images, QR schemes, and combinations",()=>{
    for (const qrUrl of ["javascript:void(0)","http://example.com","https://name:secret@example.com","https://example.com/"+"a".repeat(250)]) {
      expect(qrTarget(qrUrl)).toBeNull();
      expect(()=>validateDraft({...draft,qrUrl})).toThrow();
    }
    expect(()=>validateDraft({...draft,logo:"https://example.com/logo.png"})).toThrow();
    expect(()=>validateDraft({...draft,kind:"quote",documentType:"receipt"})).toThrow();
  });
  it("renders the optional fields in each mode and localizes the exported document",async()=>{
    for(const mode of ["light","dark","eco"] as const) {
      const receipt:Draft={...draft,mode,language:"fr",documentType:"receipt",qrUrl:"https://example.com/receipt",paymentDetails:"Virement",signature:"C. Martin"};
      const pdf=await PDFDocument.load(await renderPdf(receipt));
      expect(pdf.getSubject()).toBe(documentTitle(receipt,"fr"));
      expect(pdf.getSubject()).toBe("Reçu");
      expect(pdf.getPageCount()).toBe(1);
    }
  });
});
