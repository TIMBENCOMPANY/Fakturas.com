import { useState } from "react";
import { Check, Sparkles, Download } from "lucide-react";

interface TemplatesSectionProps {
  isDarkMode: boolean;
}

export type TemplateStyle = "Modern" | "Executive" | "Minimal";

interface TemplateData {
  style: TemplateStyle;
  tagline: string;
  recommendedType: string;
  description: string;
  badge: string;
  accentClass: string;
  sampleClient: string;
  sampleClientEmail: string;
  sampleClientAddress: string;
  sampleClientCountry: string;
  sampleProject: string;
  sampleItems: Array<{ desc: string; qty: number; price: number; tax: number }>;
  terms: string;
  paymentInstructions: string;
}

const TEMPLATES: Record<TemplateStyle, TemplateData> = {
  Modern: {
    style: "Modern",
    tagline: "SaaS Dashboard Aesthetics",
    recommendedType: "SaaS & High-Growth Startups",
    description: "Clean white layout, inspired by Stripe & QuickBooks",
    badge: "Stripe-Inspired Style",
    accentClass: "from-[#F5B942] to-[#ffda8a]",
    sampleClient: "Framer Design Corp.",
    sampleClientEmail: "billing@framer.com",
    sampleClientAddress: "85 Motion Blvd, Suite 400, London",
    sampleClientCountry: "United Kingdom",
    sampleProject: "Interactive Component Library Design",
    sampleItems: [
      { desc: "Interactive Design System - Sprint 3 & 4", qty: 25, price: 160, tax: 20 },
      { desc: "Framer Canvas Kinetic Motion Component Pipeline", qty: 1, price: 4000, tax: 20 },
      { desc: "Responsive UX Architecture Audit and Support", qty: 40, price: 120, tax: 0 }
    ],
    terms: "Payment is due within 14 business days of invoice date. late balances may incur standard interest fees.",
    paymentInstructions: "Please pay via debit/credit card using the secure check-out link, or use direct ACH routing specified below."
  },
  Executive: {
    style: "Executive",
    tagline: "Golden Luxe Flagship Double-Border Layout",
    recommendedType: "Flagship Luxury Brands & Strategic Advisory",
    description: "Dark Navy and Gold, Premium Corporate appearance",
    badge: "Elite Executive Style",
    accentClass: "from-[#F5126B] to-[#F5B942]",
    sampleClient: "Sotheby's International Realty",
    sampleClientEmail: "private-accounting@sothebys.com",
    sampleClientAddress: "Bond Street Galleria, Mayfair, London",
    sampleClientCountry: "United Kingdom",
    sampleProject: "UHNW Real Estate Development Strategy",
    sampleItems: [
      { desc: "UHNW Property Portfolio Long-Term Strategic Advisory", qty: 1, price: 28000, tax: 20 },
      { desc: "Premium Asset Restructuring & International Tax Consulting", qty: 40, price: 350, tax: 20 },
      { desc: "Discrete Project Advisory Across Premium European Hubs", qty: 1, price: 15000, tax: 0 }
    ],
    terms: "This invoice corresponds to private strategic advisory and executive deliverables. Terms are Net-7 from statement issue date.",
    paymentInstructions: "Private Bank Transfer: IBAN GB12 RBOS 1002 0034 5678 90. SWIFT/BIC: RBOSGB2LXXX. Reference: INV-2026-EXEC."
  },
  Minimal: {
    style: "Minimal",
    tagline: "Ultra Clean Swiss Typography",
    recommendedType: "C-Level Advisors & Consultants",
    description: "Ultra-clean minimalist design, Black, white and light gray",
    badge: "Apple & Linear Style",
    accentClass: "from-[#111827] to-[#4B5563]",
    sampleClient: "Notion Labs UK Ltd",
    sampleClientEmail: "eng-finance@notion.so",
    sampleClientAddress: "23 Wardour Street, Soho, London",
    sampleClientCountry: "United Kingdom",
    sampleProject: "Documentation Integrity Protocol",
    sampleItems: [
      { desc: "Technical Documentation Structural Mapping Blueprint", qty: 20, price: 150, tax: 0 },
      { desc: "Custom JSON Documentation Developer API Schema", qty: 10, price: 180, tax: 0 },
      { desc: "Interactive Cloud Content Integration Consulting", qty: 1, price: 3200, tax: 0 }
    ],
    terms: "Net-30 payment structure. Balance is due within thirty calendar days of invoice date.",
    paymentInstructions: "Barclays Bank Wire Transfer: Sort Code 20-00-00, Account 12345678. Payment Reference: INV-2026-MIN."
  }
};

export default function TemplatesSection({ isDarkMode }: TemplatesSectionProps) {
  const [selectedStyle, setSelectedStyle] = useState<TemplateStyle>("Modern");
  const [previewScale, setPreviewScale] = useState<boolean>(false);
  const data = TEMPLATES[selectedStyle];

  const handlePreviewTrigger = () => {
    setPreviewScale(true);
    setTimeout(() => setPreviewScale(false), 240);
  };

  const getSubtotal = () => {
    return data.sampleItems.reduce((acc, curr) => acc + (curr.qty * curr.price), 0);
  };

  const getTaxAmount = () => {
    return data.sampleItems.reduce((acc, curr) => acc + ((curr.qty * curr.price) * (curr.tax / 100)), 0);
  };

  const subtotal = getSubtotal();
  const taxAmount = getTaxAmount();
  const totalAmount = subtotal + taxAmount;

  return (
    <section id="invoice-templates" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-left py-16">
      
      {/* Background radial blobs holding the brand theme */}
      <div className="absolute top-1/4 right-1/4 w-[600px] h-[400px] bg-[#F5B942]/5 blur-[130px] pointer-events-none rounded-full"></div>
      <div className="absolute bottom-1/3 left-1/10 w-[400px] h-[300px] bg-[#0A1020]/20 dark:bg-sky-500/5 blur-[120px] pointer-events-none rounded-full"></div>

      <div className="max-w-3xl mb-12 space-y-4">
        <span className="inline-flex items-center gap-1.5 bg-[#F5B942]/10 border border-[#F5B942]/20 px-4 py-1.5 rounded-full text-[10px] font-mono tracking-widest text-[#F5B942] uppercase font-bold">
          <Sparkles className="w-3.5 h-3.5" /> PROFESSIONAL INVOICING STANDARDS
        </span>
        <h2 className={`font-display font-medium text-3xl sm:text-5xl tracking-tight leading-none transition-colors duration-300 ${
          isDarkMode ? "text-white" : "text-[#0A1020]"
        }`}>
          Professional <span className="text-[#F5B942] font-semibold">Invoice Templates</span> for global business.
        </h2>
        <p className={`text-sm max-w-2xl transition-colors duration-300 leading-relaxed ${
          isDarkMode ? "text-slate-400" : "text-slate-650"
        }`}>
          Experience three premium structured layouts compliant with standard accounting practices and tailored to modern enterprises.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: TEMPLATE SELECTION PANEL (4 Columns) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          <p className="text-[10px] font-mono tracking-widest text-slate-500 uppercase font-black pl-1">
            SELECT INVOICE LAYOUT ({Object.keys(TEMPLATES).length})
          </p>
          
          <div className="flex flex-col gap-3">
            {(Object.keys(TEMPLATES) as TemplateStyle[]).map((style) => {
              const item = TEMPLATES[style];
              const isSelected = selectedStyle === style;

              return (
                <button
                  id={`btn-template-${style.toLowerCase()}`}
                  key={style}
                  onClick={() => {
                    setSelectedStyle(style);
                    handlePreviewTrigger();
                  }}
                  className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col gap-3.5 text-left group cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? isDarkMode
                        ? "bg-[#0c1630] border-[#F5B942] text-white shadow-xl shadow-[#F5B942]/10 scale-[1.01]"
                        : "bg-[#fcf8ee] border-[#F5B942] text-[#0A1020] shadow-md scale-[1.01]"
                      : isDarkMode
                        ? "bg-[#091225]/40 border-white/5 text-slate-400 hover:border-white/15 hover:bg-[#0a142c]/70 hover:scale-[1.005]"
                        : "bg-white border-slate-200 text-slate-650 hover:bg-slate-50 hover:border-slate-350 hover:scale-[1.005]"
                  }`}
                >
                  {/* Visual colored accent bar indicating the brand style */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-all duration-300 ${
                    isSelected 
                      ? "bg-[#F5B942]" 
                      : "bg-slate-700 dark:bg-slate-800 opacity-20 group-hover:opacity-40"
                  }`}></div>

                  <div className="flex justify-between items-start w-full pl-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-mono text-xs font-black tracking-wider uppercase ${
                          isSelected ? "text-[#F5B942]" : "text-slate-400 dark:text-slate-500"
                        }`}>
                          FAKTURAS {style}
                        </span>
                        {isSelected && (
                          <span className="flex h-1.5 w-1.5 rounded-full bg-[#F5B942]"></span>
                        )}
                      </div>
                      <h4 className={`font-semibold text-sm leading-snug ${
                        isSelected ? "text-slate-900 dark:text-white" : isDarkMode ? "text-slate-200" : "text-slate-800"
                      }`}>
                        {item.description}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                        {item.recommendedType}
                      </p>
                    </div>

                    <span className={`text-[8px] font-mono uppercase font-black px-2 py-0.5 rounded-full border tracking-widest shrink-0 ${
                      isSelected
                        ? "bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30"
                        : "bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 border-transparent"
                    }`}>
                      {item.badge.split(" ")[0]}
                    </span>
                  </div>

                  {/* MINI PREVIEW THUMBNAIL GRAPHIC */}
                  <div className="w-full h-12 rounded-lg bg-slate-950/20 dark:bg-slate-950/50 border border-white/5 flex items-center p-2.5 overflow-hidden transition-all relative select-none pl-4">
                    {style === "Modern" && (
                      <div className="absolute inset-x-0 top-0 h-1 bg-[#F5B942]"></div>
                    )}
                    {style === "Executive" && (
                      <div className="absolute inset-0 bg-[#09152C] border-2 border-[#F5B942]/20"></div>
                    )}
                    {style === "Minimal" && (
                      <div className="absolute inset-0 bg-[#f8fafc] dark:bg-slate-900/10"></div>
                    )}

                    {/* Left details grid simulating document structure */}
                    <div className="flex-1 space-y-1.5 relative">
                      <div className="flex items-center gap-1.5">
                        <div className={`w-3 h-3 rounded-sm flex items-center justify-center font-bold text-[7px] ${
                          style === "Modern" ? "bg-[#F5126B] text-white" :
                          style === "Executive" ? "bg-[#F5B942] text-[#000000]" : "border border-slate-400 text-slate-500 text-[6px]"
                        }`}>F</div>
                        <div className="h-1.5 w-10 bg-slate-600/30 rounded"></div>
                      </div>
                    </div>

                    {/* Right summary block */}
                    <div className="text-right flex flex-col justify-center items-end relative gap-1">
                      <div className="h-1 w-8 bg-slate-600/20 rounded"></div>
                      {style === "Executive" ? (
                        <div className="h-3 w-12 bg-[#F5B942]/10 border border-[#F5B942]/30 rounded flex items-center justify-center text-[7px] font-mono font-extrabold text-[#F5B942]">$43,000</div>
                      ) : (
                        <div className="h-2 w-10 bg-slate-600/40 rounded-sm"></div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-1 ${
            isDarkMode ? "border-white/5 bg-[#091122]/60 text-slate-400" : "border-slate-250 bg-[#FAF8F3]/70 text-slate-650 shadow-sm"
          }`}>
            <span className="text-[#F5B942] font-semibold text-[10px] font-mono uppercase tracking-widest block">Accounting Compliance</span>
            <p className="font-sans leading-relaxed">
              Our <span className="text-[#F5B942] font-medium font-mono">{selectedStyle}</span> template aligns with standard international invoice requirements. It features structured company, client, taxation, and terms modules.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: PREVIEW VIEWPORT AREA (8 Columns) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <p className="text-[10px] font-mono tracking-widest text-slate-500 uppercase font-black pl-1">
            INVOICE PREVIEW ({selectedStyle.toUpperCase()} TEMPLATE STYLE)
          </p>

          <div className={`border rounded-3xl relative transition-all duration-300 min-h-[640px] flex flex-col justify-between overflow-hidden shadow-2xl ${
            previewScale ? "scale-[0.99] opacity-90" : "scale-100 opacity-100"
          } ${
            selectedStyle === "Modern" ? "bg-white border-slate-250 text-slate-900" :
            selectedStyle === "Minimal" ? "bg-[#FAF9F6] border-slate-350 text-slate-900" :
            /* Executive is deep luxury Navy and Gold theme */
            "bg-[#09152C] border-2 border-[#F5B942]/35 text-slate-100 placeholder-slate-400"
          }`}>

            {/* Special Double Borders for Executive Layout */}
            {selectedStyle === "Executive" && (
              <div className="absolute inset-1.5 border border-[#F5B942]/20 rounded-[22px] pointer-events-none z-10"></div>
            )}

            {/* Accent bars on page margin top depending on theme */}
            {selectedStyle === "Modern" && (
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#F5B942] to-amber-400 z-10"></div>
            )}
            {selectedStyle === "Minimal" && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-neutral-900 z-10"></div>
            )}

            {/* Top Label Tag */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-950/40 border border-white/10 backdrop-blur px-3 py-1 rounded-md text-[8px] font-mono tracking-widest text-[#F5B942] uppercase font-bold select-none">
              LIVE DIGITAL PREVIEW
            </div>

            {/* A4 PAPER WRAPPER WITH GENEROUS SPACING STRUCTURE */}
            <div className="p-8 sm:p-12 flex-1 flex flex-col justify-between gap-10">
              
              {/* DOCUMENT BRAND & METADATA LINE */}
              <div className="space-y-6">
                
                {/* Visual Header Grid */}
                <div className="flex justify-between items-start flex-wrap gap-6 border-b pb-6 text-left border-current/10">
                  
                  {/* Business Corporate Identity */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm select-none ${
                        selectedStyle === "Executive" ? "bg-[#F5B942] text-black" : "bg-black text-white"
                      }`}>
                        F
                      </div>
                      
                      <span className={`font-mono text-base font-black tracking-widest ${
                        selectedStyle === "Executive" ? "text-[#F5B942]" : "text-slate-950 dark:text-current"
                      }`}>
                        FAKTURAS
                      </span>
                    </div>

                    <div className="space-y-0.5 font-mono text-[9px] text-slate-405">
                      <p>INVOICE NUMBER: <span className="font-bold text-current/80">INV-2026-{selectedStyle.substring(0, 3).toUpperCase()}</span></p>
                      <p>ISSUE date: <span className="font-bold text-current/80">MAY 29, 2026</span></p>
                      <p>COMPANY NAME: <span className="font-bold text-current/80">FAKTURAS OPERATIONS INC.</span></p>
                    </div>
                  </div>

                  {/* Template Meta */}
                  <div className="text-right flex flex-col items-end gap-1 font-mono">
                    <span className={`text-[9px] font-mono tracking-widest font-black uppercase rounded px-3 py-1 border ${
                      selectedStyle === "Executive" ? "bg-[#F5B942]/10 text-[#F5B942] border-[#F5B942]/30" : "bg-slate-100 text-slate-800 border-slate-350"
                    }`}>
                      {selectedStyle} Preset
                    </span>
                    <p className="text-[9px] text-slate-405 mt-1 uppercase">CONTACT EMAIL: finance@fakturas.com</p>
                    {selectedStyle === "Executive" && (
                      <div className="flex items-center gap-1.5 text-[#F5B942] text-[8px] font-bold mt-1 uppercase tracking-widest">
                        <Check className="w-3 h-3 stroke-[2.5]" /> PREMIUM VERIFIED STATEMENT
                      </div>
                    )}
                  </div>
                </div>

                {/* B2B CO-SIGNERS AREA */}
                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-left ${
                  selectedStyle === "Executive" ? "text-slate-300" : "text-slate-650"
                }`}>
                  <div className="space-y-2">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#F5B942] font-semibold">CLIENT INFORMATION</span>
                    <div className="space-y-0.5">
                      <h5 className={`font-bold text-sm ${
                        selectedStyle === "Executive" ? "text-white" : "text-slate-950"
                      }`}>
                        {data.sampleClient}
                      </h5>
                      <p className="italic">{data.sampleClientEmail}</p>
                      <p className="opacity-80">{data.sampleClientAddress}</p>
                      <p className="opacity-80 font-mono text-[10px] uppercase tracking-wider">{data.sampleClientCountry}</p>
                    </div>
                  </div>

                  <div className="space-y-2 sm:text-right sm:items-end sm:flex sm:flex-col">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#F5B942] font-semibold block">COMPANY INFORMATION</span>
                    <div className="space-y-0.5 sm:text-right">
                      <h5 className={`font-bold text-sm ${
                        selectedStyle === "Executive" ? "text-white" : "text-slate-950"
                      }`}>
                        Fakturas Operations Inc.
                      </h5>
                      <p className="italic">finance@fakturas.com</p>
                      <p className="opacity-80">Amsterdam, Netherlands</p>
                      <p className="opacity-80 font-mono text-[10px] uppercase tracking-wider">Tax ID: NL812345678B01</p>
                    </div>
                  </div>
                </div>

                {/* BILLING SEGMENT SECTION */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b pb-1 border-current/10">
                    <h5 className="text-xs font-mono tracking-widest text-[#F5B942] font-bold">
                      BILLING ITEMS & TAX SUMMATION
                    </h5>
                    <span className="text-[9px] text-slate-405 font-mono italic">PROJECT: {data.sampleProject}</span>
                  </div>

                  <div className="overflow-x-auto scrollbar-none">
                    <table className="w-full text-left border-collapse min-w-[500px] text-xs">
                      <thead>
                        <tr className="border-b pb-2 text-[9px] font-mono tracking-widest uppercase opacity-60">
                          <th className="py-2.5 font-bold">Line Item Description</th>
                          <th className="py-2.5 w-16 text-center font-bold">QTY</th>
                          <th className="py-2.5 w-24 text-right font-bold">Unit Price</th>
                          <th className="py-2.5 w-16 text-center font-bold">Tax</th>
                          <th className="py-2.5 w-28 text-right font-bold">Line Total (USD)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-current/5">
                        {data.sampleItems.map((item, idx) => (
                          <tr key={idx} className="align-middle">
                            <td className={`py-4 pr-3 ${
                              selectedStyle === "Executive" ? "text-white font-medium" : "text-slate-950 font-semibold"
                            }`}>
                              {item.desc}
                            </td>
                            <td className="py-4 text-center font-mono opacity-80">{item.qty}</td>
                            <td className="py-4 text-right font-mono opacity-80">${item.price.toFixed(2)}</td>
                            <td className="py-4 text-center font-mono text-[10px] opacity-80">{item.tax}%</td>
                            <td className={`py-4 text-right font-mono font-bold ${
                              selectedStyle === "Executive" ? "text-white" : "text-slate-950"
                            }`}>
                              ${((item.qty * item.price) + (item.qty * item.price * (item.tax / 100))).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* FOOTER & TOTALS SUMMARY WRAPPER */}
              <div className="space-y-6 pt-4 border-t border-current/10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  
                  {/* Left Notes/Directions Panel */}
                  <div className="space-y-4">
                    <div className="space-y-1.5 text-xs text-left leading-relaxed">
                      <span className="text-[9px] font-mono tracking-widest uppercase opacity-60 font-semibold block">Terms of Service Settlement</span>
                      <p className="opacity-75">{data.terms}</p>
                    </div>

                    <div className="space-y-1 text-xs text-left leading-relaxed font-sans">
                      <span className="text-[9px] font-mono tracking-widest uppercase opacity-60 font-semibold block">Remittance Instructions</span>
                      <p className="opacity-75 text-[11px] bg-current/[0.03] p-3.5 rounded-xl border border-current/[0.04]">
                        {data.paymentInstructions}
                      </p>
                    </div>
                  </div>

                  {/* Right hand calculations column */}
                  <div className="space-y-3">
                    <div className={`p-4 rounded-2xl space-y-2 border ${
                      selectedStyle === "Executive" 
                        ? "bg-black/40 border-[#F5B942]/25" 
                        : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}>
                      <div className="flex justify-between items-center text-xs opacity-70">
                        <span>Line Items Subtotal:</span>
                        <span className="font-mono font-bold">${subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                      </div>

                      <div className="flex justify-between items-center text-xs opacity-70">
                        <span>Tax Amount:</span>
                        <span className="font-mono text-[#F5B942] font-semibold">+${taxAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                      </div>

                      <div className="border-t border-current/10 my-1 pt-2 flex justify-between items-center">
                        <span className="font-bold text-xs uppercase tracking-wider">Total Due / Grand Total:</span>
                        <span className={`font-mono text-base font-black text-[#F5C542]`}>
                          ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    {/* Flagship QR Certificate Verification Block - EXCLUSIVE TO EXECUTIVE */}
                    {selectedStyle === "Executive" && (
                      <div className="p-3 bg-[#0a0a0a]/80 border border-[#F5B942]/15 rounded-xl flex items-center gap-3 select-none text-left">
                        <div className="w-10 h-10 border border-[#F5B942]/30 p-1 rounded-md shrink-0 bg-white/5 flex flex-col justify-between">
                          <div className="flex justify-between">
                            <div className="w-2.5 h-2.5 bg-[#F5B942]"></div>
                            <div className="w-2.5 h-2.5 bg-[#F5B942]"></div>
                          </div>
                          <div className="flex justify-between">
                            <div className="w-2.5 h-2.5 bg-[#F5B942]"></div>
                            <div className="w-1 h-1 bg-[#F5B942]/50"></div>
                          </div>
                        </div>
                        <div className="font-mono text-[8px] space-y-0.5 text-[#F5B942]">
                          <p className="font-bold leading-none uppercase">VERIFIED SECURE COSIGNATURE</p>
                          <p className="opacity-70">HASH-ID: SHA256//B2B90-FAK-VIP</p>
                          <p className="opacity-50 font-light">Authorized by Fakturas Core</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom legal compliance line with trademark branding */}
                <div className="pt-4 border-t border-current/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-[9px] font-mono text-slate-405">
                  <p>Generated with Fakturas. Secure Payment Protection Active.</p>
                  <p className="text-[#F5B942] tracking-wider uppercase font-black">WWW.FAKTURAS.COM — SECURE PDF STATEMENT</p>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
