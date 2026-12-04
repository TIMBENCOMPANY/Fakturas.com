// Collection profiles for review. These are not validators for filing or tax treatment.
export const invoiceFields = {
  common:["issuerLegalName","issuerAddress","buyerLegalName","buyerAddress","sequence","issueDate","supplyDate","currency","lineItems","taxCategory","exemptionReason","taxBreakdown","paymentTerms","originalInvoiceReference"],
  FR:["siren","sellerVatId","buyerSiren","deliveryAddress","supplyCategory","vatOnDebitsOption","platformRoutingId"],
  DE:["steuerNrOrUstIdNr","buyerVatId","servicePeriod","buyerReference","leitwegIdIfPublicBuyer"],
  ES:["sellerNif","buyerNif","invoiceSeries","transactionDate","taxRegime","rectificationReason","originalSeriesAndNumber"],
  GB:["companyRegistrationNumber","sellerVatNumber","buyerVatNumber","taxPoint","sterlingVatAmountIfApplicable"],
  SA:["sellerVatRegistration","buyerVatRegistration","nationalAddress","invoiceTypeCode","issueTime","uuid","previousInvoiceHash","counter","clearanceOrReportingReference"]
} as const;

export type ViesResult = "valid"|"invalid"|"unavailable"|"unsupported";
const viesPrefixes=new Set("AT BE BG HR CY CZ DE DK EE EL ES FI FR HU IE IT LT LU LV MT NL PL PT RO SE SI SK XI".split(" "));
export async function checkVies(country:string,number:string,transport:typeof fetch):Promise<ViesResult>{
  const countryCode=country==="GR"?"EL":country;
  if(!viesPrefixes.has(countryCode))return "unsupported";
  const vatNumber=number.replace(/[ .-]/g,"").toUpperCase();
  if(!/^[0-9A-Z]{2,14}$/.test(vatNumber))throw Error("Invalid VAT number format");
  try{
    const res=await transport("https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({countryCode,vatNumber}),
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)
    });
    if(!res.ok)return "unavailable";
    const value=await res.json();
    if(value.countryCode!==countryCode || value.vatNumber!==vatNumber || typeof value.valid!=="boolean" ||
       (value.userError && !["VALID","INVALID"].includes(value.userError)))return "unavailable";
    return value.valid?"valid":"invalid";
  }catch{return "unavailable";}
}
