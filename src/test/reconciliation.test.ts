import { describe, expect, it } from "vitest";
import { agreementSchema, workValuesSchema, sharedReceiptText, type ReconciliationDetail } from "@/lib/reconciliation";
import { workerReportSchema } from "@/lib/karya";
const values = {attendance: "present", hours: 9, overtime_hours: 1, tasks: "Built a wall", agreed_conditions: "Water provided"};
const agreement = {...values, earned_wages: 900, wage_calculation: "8 regular hours at 100 plus 1 overtime hour at 100"};
describe("Reconciliation input integrity", () => {
  it("preserves the worker's original 9 hours", () => expect(workValuesSchema.parse(values).hours).toBe(9));
  it("accepts the supervisor's independent 8 hours without changing the worker's input", () => {
    expect(workValuesSchema.parse({...values, hours: 8}).hours).toBe(8); expect(values.hours).toBe(9);
  });
  it("requires an explicit agreed wage instead of assuming a calculated amount", () => expect(agreementSchema.safeParse({...agreement, earned_wages: ""}).success).toBe(false));
  it("requires the agreed wage calculation", () => expect(agreementSchema.safeParse({...agreement, wage_calculation: ""}).success).toBe(false));
  it("rejects silently rounded work hours", () => expect(workValuesSchema.safeParse({...values, hours: 8.123}).success).toBe(false));
  it("preserves exactly reviewed task wording", () => expect(workValuesSchema.parse({...values, tasks: "  Built a wall.  "}).tasks).toBe("  Built a wall.  "));
  it("does not replace unknown hours with zero", () => expect(workValuesSchema.safeParse({...values, attendance: "absent", hours: "", overtime_hours: 0}).success).toBe(false));
  it("requires overtime to be part of total hours, not added again", () => expect(workValuesSchema.safeParse({...values, hours: 8, overtime_hours: 9}).success).toBe(false));
  it("preserves explicitly supplied work conditions on original report submission", () => {
    const result = workerReportSchema.parse({...values, project_id: "00000000-0000-4000-8000-000000000001", worker_id: "00000000-0000-4000-8000-000000000002", submission_id: "00000000-0000-4000-8000-000000000003", work_date: "2026-11-28"}); expect(result.agreed_conditions).toBe("Water provided");
  });
  it("does not produce a shared receipt before one is actually issued", () => {
    expect(() => sharedReceiptText({receipt: null} as ReconciliationDetail)).toThrow("A shared receipt has not been issued");
  });
});