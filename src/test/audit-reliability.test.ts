import { describe, expect, it, vi } from "vitest";
import { parsePendingClaim } from "@/lib/join-state";
import { financialSchema } from "@/lib/karya";
import { saveFinancialSubmission } from "@/lib/financial-records";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/integrations/supabase/client",()=>({supabase:{rpc:vi.fn()}}));
const id="00000000-0000-4000-8000-000000000001";
describe("Audit reliability regressions",()=>{
  it("ignores malformed pending claims without blocking invitation validation",()=>{
    expect(parsePendingClaim("not-json")).toBeNull();
    expect(parsePendingClaim(JSON.stringify({token:"wrong",workerId:id}))).toBeNull();
    expect(parsePendingClaim(JSON.stringify({token:"a".repeat(43),workerId:id}))).toEqual({token:"a".repeat(43),workerId:id});
  });
  it("preserves the same financial request identity through retry",async()=>{
    const rpc=vi.mocked(supabase.rpc);rpc.mockResolvedValue({data:{id,replayed:true},error:null} as never);
    const submission={requestId:id,projectId:id,record:{kind:"expense",amount:10,recorded_on:"2026-11-29",description:"Test expense",worker_id:null,receipt_id:null}};
    await saveFinancialSubmission(submission);await saveFinancialSubmission(submission);
    expect(rpc).toHaveBeenNthCalledWith(1,"append_financial_record",{_request_id:id,_project_id:id,_record:submission.record});
    expect(rpc).toHaveBeenNthCalledWith(2,"append_financial_record",{_request_id:id,_project_id:id,_record:submission.record});
  });
  it("rejects fractional cents rather than silently changing saved amounts",()=>{
    expect(financialSchema.safeParse({kind:"expense",amount:1.001,recorded_on:"2026-11-29",description:"Test expense"}).success).toBe(false);
  });
  it("rejects nonexistent financial record dates",()=>{
    expect(financialSchema.safeParse({kind:"expense",amount:1,recorded_on:"2026-02-30",description:"Test expense"}).success).toBe(false);
  });
});