import {describe,expect,it} from "vitest";
import {actualResult,projectedResult,remainingWages} from "@/lib/finance";
import {moneyInput,projectDetailsSchema} from "@/lib/karya";
describe("Recorded financial figures",()=>{
 it("does not treat missing revenue as a verified zero",()=>expect(actualResult(null,200,30)).toBeNull());
 it("requires an expense record before actual profit is known",()=>expect(actualResult(500,null,null)).toBeNull());
 it("keeps project budgets out of actual revenue",()=>expect(actualResult(null,100,20)).toBeNull());
 it("subtracts recorded expenses from recorded revenue",()=>expect(actualResult(1000,300,200)).toBe(500));
 it("requires every projected input",()=>expect(projectedResult(1000,300,null)).toBeNull());
 it("preserves a projected loss",()=>expect(projectedResult(100,200,50)).toBe(-150));
 it("does not invent pending wages without confirmed earnings",()=>expect(remainingWages(null,null)).toBeNull());
 it("deducts wage payments from confirmed earnings",()=>expect(remainingWages(500,200)).toBe(300));
 it("distinguishes a deliberately recorded zero from an empty amount",()=>{expect(moneyInput.parse("")).toBeNull();expect(moneyInput.parse("0")).toBe(0);});
 it("rejects an end date before a start date",()=>expect(projectDetailsSchema.safeParse({name:"Site",location:"",start_date:"2026-11-28",end_date:"2026-11-27",budget:"",projected_wage_cost:"",projected_other_cost:"",expected_revenue:""}).success).toBe(false));
 it("keeps unspecified working days unknown",()=>expect(projectDetailsSchema.parse({name:"Site",location:"",start_date:"",end_date:"",budget:"",projected_wage_cost:"",projected_other_cost:"",expected_revenue:"",expected_working_days:""}).expected_working_days).toBeNull());
 it("requires a positive whole number of expected working days",()=>{const input={name:"Site",location:"",start_date:"",end_date:"",budget:"",projected_wage_cost:"",projected_other_cost:"",expected_revenue:""};expect(projectDetailsSchema.safeParse({...input,expected_working_days:0}).success).toBe(false);expect(projectDetailsSchema.safeParse({...input,expected_working_days:2.5}).success).toBe(false);expect(projectDetailsSchema.parse({...input,expected_working_days:10}).expected_working_days).toBe(10);});
});
