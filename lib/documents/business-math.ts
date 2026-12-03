import {calculate, emptyItem, type Currency} from "./model";

function minorUnits(price: string, currency: Currency) {
  return calculate([{...emptyItem(),price}],currency).subtotal;
}

export function salesTax(price: string, rate: string, currency: Currency) {
  const net = minorUnits(price,currency);
  if (!/^\d{1,3}(?:\.\d{1,4})?$/.test(rate)) throw Error("Invalid sales tax rate");
  const [whole, fraction=""] = rate.split(".");
  const scaledRate = BigInt(whole + fraction.padEnd(4,"0"));
  if (scaledRate > 1000000n) throw Error("Invalid sales tax rate");
  const tax = (net * scaledRate + 500000n) / 1000000n;
  return {net, tax, total:net+tax};
}

export function profitMargin(sales: string, costs: string, currency: Currency) {
  const revenue = minorUnits(sales,currency), cost = minorUnits(costs,currency);
  const profit = revenue-cost;
  const magnitude = profit < 0n ? -profit : profit;
  const marginBps = revenue ? ((magnitude*10000n + revenue/2n) / revenue) * (profit<0n?-1n:1n) : null;
  return {revenue, cost, profit, marginBps};
}

export function marginPercent(bps:bigint, lang:string) {
  const absolute = bps<0n ? -bps : bps;
  const integer = absolute/100n;
  const signed = bps<0n ? (integer ? -integer : -0) : integer;
  const number = new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const fraction = new Intl.NumberFormat(lang,{useGrouping:false,minimumIntegerDigits:2}).format(absolute%100n);
  const digits = number.formatToParts(signed).map(p=>p.type==="fraction"?fraction:p.value).join("");
  return new Intl.NumberFormat(lang,{style:"percent"}).formatToParts(0).map(p=>p.type==="integer"?digits:p.value).join("");
}
