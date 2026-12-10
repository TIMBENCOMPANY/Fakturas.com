// Offline publishing tool. Run with Node 24 and Poppler's pdftoppm on PATH.
import { registerHooks, createRequire } from "node:module";
import { mkdtemp, mkdir, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { PDFDocument } from "pdf-lib";

const root = new URL("../", import.meta.url);
const lib = new URL("lib/", root).href;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/lib/")) return next(new URL(specifier.slice(2) + ".ts", root).href, context);
    if (context.parentURL?.startsWith(lib) && specifier.startsWith(".") && !path.extname(specifier))
      return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});
const { renderPdf } = await import("../lib/documents/pdf.ts");
const { templates } = await import("../lib/documents/templates.ts");
const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", {paths:[require.resolve("next/package.json")]}));
const execute = promisify(execFile);
// Fictional issuer artwork used only for the printed gallery specimens.
const sampleLogo = await sharp(Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="88" viewBox="0 0 220 88"><rect width="220" height="88" rx="6" fill="#171717"/><g fill="none" stroke="#F5BB48" stroke-width="5" stroke-linejoin="round"><path d="M32 62V26l28 36V26M76 26h26v36H76zM116 26l15 36 15-36M156 62l16-36 16 36M161 50h22"/></g></svg>'
)).ensureAlpha().png().toBuffer();

const copy = {
  en: ["Design consultation", "Visual identity", "Production artwork", "Project handover", "Payment by bank transfer. Please quote the invoice number."],
  fr: ["Conseil en design", "Identité visuelle", "Fichiers de production", "Livraison du projet", "Paiement par virement. Merci d’indiquer le numéro de facture."],
  es: ["Consultoría de diseño", "Identidad visual", "Artes finales", "Entrega del proyecto", "Pago por transferencia bancaria. Indique el número de factura."],
  ar: ["استشارات التصميم", "الهوية البصرية", "ملفات الإنتاج", "تسليم المشروع", "الدفع عن طريق التحويل المصرفي. يُرجى ذكر رقم الفاتورة."],
  de: ["Designberatung", "Visuelle Identität", "Druckvorlagen", "Projektübergabe", "Bitte per Überweisung bezahlen und die Rechnungsnummer angeben."],
};

const temp = await mkdtemp(path.join(tmpdir(),"fakturas-samples-"));
try {
  if (process.argv.includes("--tool-examples")) {
    const examples = JSON.parse(await readFile(new URL("lib/i18n/tool-examples.json", root), "utf8"));
    for (const example of examples) {
      const draft = {
        ...(example.kind === "quote" ? {kind:"quote"} : {kind:"invoice", documentType:example.kind}),
        language: example.lang, mode: "light", template: "signature", accent: "#F5BB48",
        seller: example.seller, client: "Studio Atlas", currency: example.currency,
        date: "2026-03-10", due: example.kind === "quote" ? "2026-03-31" : "2026-03-10",
        items: example.items, notes: example.notes, paymentDetails: example.paymentDetails,
        sellerAddress: "", clientAddress: "", email: "",
      };
      const bytes = await renderPdf(draft, example.number);
      if ((await PDFDocument.load(bytes)).getPageCount() !== 1) throw Error("Expected a single-page example");
      const base = path.join(temp, "example");
      await writeFile(base+".pdf", bytes);
      await execute("pdftoppm", ["-singlefile","-png","-scale-to","960",base+".pdf",base]);
      const output = new URL("public/templates/samples/"+example.lang+"/"+example.kind+"-example.webp", root);
      await sharp(await readFile(base+".png")).webp({quality:88}).toFile(fileURLToPath(output));
    }
  } else for (const [language, labels] of Object.entries(copy)) {
    const directory = new URL("public/templates/samples/"+language+"/",root);
    await mkdir(directory,{recursive:true});
    for (const template of templates) {
      for (const mode of ["light","dark","eco"]) {
        const values = [["2","125"],["1","820"],["4","95"],["1","150"]];
        const draft = {
          kind:"invoice", language, mode, template:template.id, accent:template.accent,
          seller:"Atelier Nord", sellerAddress:"18 rue du Mail\n75002 Paris",
          client:"Studio Atlas", clientAddress:"24 avenue Victor Hugo\n69002 Lyon",
          email:"accounts@example.com", currency:"EUR", date:"2026-05-04", due:"2026-06-03",
          ...(template.family ? {seller:"Nova Studio",logo:"data:image/png;base64,"+sampleLogo.toString("base64"),qrUrl:"https://fakturas.com"} : {}),
          notes:"", paymentDetails:labels[4], items:values.map(([quantity,price],index)=>({
            description:labels[index],quantity,price,discount:"0",vat:"20",
          })),
        };
        const bytes=await renderPdf(draft,"INV-2026-0042");
        const pdf = await PDFDocument.load(bytes);
        if (pdf.getPageCount() !== 1) throw Error("Gallery specimen unexpectedly paginated: "+[language,template.id,mode].join("/"));
        const base=path.join(temp,"page");
        await writeFile(base+".pdf",bytes);
        await execute("pdftoppm",["-singlefile","-png","-scale-to","1440",base+".pdf",base]);
        const output = fileURLToPath(new URL(template.id+"-"+mode+".webp",directory));
        await sharp(await readFile(base+".png")).webp({quality:86,effort:4}).toFile(output);
      }
    }
    console.log("Generated "+templates.length*3+" "+language+" previews");
  }
} finally {
  await rm(temp,{recursive:true,force:true});
}
