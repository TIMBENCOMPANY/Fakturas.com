import {describe,it,expect} from "vitest";
import {profitMargin,salesTax,marginPercent} from "@/lib/documents/business-math";

describe("business calculators",()=>{
  it("rounds fractional sales tax at the currency’s minor unit",()=>{
    expect(salesTax("100","8.875","USD")).toEqual({net:10000n,tax:888n,total:10888n});
    expect(salesTax("1","50","JPY").tax).toBe(1n);
    expect(salesTax("0.005","10","BHD").tax).toBe(1n);
    expect(salesTax("50","0","EUR").total).toBe(5000n);
  });
  it("rejects nonmonetary inputs and out-of-range rates",()=>{
    for(const rate of ["100.01","-1","1.00001","1e6"]) expect(()=>salesTax("1",rate,"USD")).toThrow();
    expect(()=>profitMargin("10.01","10","JPY")).toThrow();
    expect(()=>profitMargin("100","-1","USD")).toThrow();
  });
  it("uses revenue as denominator and rounds negative margins symmetrically",()=>{
    expect(profitMargin("100","60","EUR")).toEqual({revenue:10000n,cost:6000n,profit:4000n,marginBps:4000n});
    expect(profitMargin("3","4","EUR").marginBps).toBe(-3333n);
    expect(profitMargin("0","10","EUR")).toEqual({revenue:0n,cost:1000n,profit:-1000n,marginBps:null});
    expect(profitMargin("1","1","KWD").marginBps).toBe(0n);
  });
  it("formats exact percentages including negative fractional and very large values",()=>{
    expect(marginPercent(-1n,"en")).toBe("-0.01%");
    expect(marginPercent(4000n,"de")).toMatch(/40,00\s%/);
    expect(marginPercent(-9999999999989900n,"en")).toBe("-99,999,999,999,899.00%");
  });
});
