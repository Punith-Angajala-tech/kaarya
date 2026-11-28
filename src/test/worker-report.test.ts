import {describe, expect, it} from "vitest";
import {workerReportSchema} from "@/lib/karya";
const report = {submission_id: "00000000-0000-4000-8000-000000000001", worker_id: "00000000-0000-4000-8000-000000000002", project_id: "00000000-0000-4000-8000-000000000003", work_date: "2026-11-28", attendance: "present", hours: "8.5", overtime_hours: "0.5", tasks: "Built a wall"};
describe("Worker report rules", () => {
  it("preserves exact reported working hours", () => expect(workerReportSchema.parse(report).hours).toBe(8.5));
  it("preserves task details exactly, including reviewed speech", () => expect(workerReportSchema.parse({...report, tasks: "  Built a wall.  "}).tasks).toBe("  Built a wall.  "));
  it("never silently rounds hours", () => expect(workerReportSchema.safeParse({...report, hours: "8.123"}).success).toBe(false));
  it("rejects more than 24 working hours", () => expect(workerReportSchema.safeParse({...report, hours: 25}).success).toBe(false));
  it("rejects negative hours", () => expect(workerReportSchema.safeParse({...report, hours: -1}).success).toBe(false));
  it("requires explicit hours", () => expect(workerReportSchema.safeParse({...report, hours: ""}).success).toBe(false));
  it("rejects overtime greater than total hours", () => expect(workerReportSchema.safeParse({...report, overtime_hours: 9}).success).toBe(false));
  it("rejects negative overtime", () => expect(workerReportSchema.safeParse({...report, overtime_hours: -1}).success).toBe(false));
  it("requires tasks when present", () => expect(workerReportSchema.safeParse({...report, tasks: " "}).success).toBe(false));
  it("accepts an absent day with zero hours", () => expect(workerReportSchema.safeParse({...report, attendance: "absent", hours: 0, overtime_hours: 0, tasks: ""}).success).toBe(true));
  it("does not rewrite hours when attendance changes to absent", () => expect(workerReportSchema.safeParse({...report, attendance: "absent"}).success).toBe(false));
  it("bounds task details to 2000 characters", () => expect(workerReportSchema.safeParse({...report, tasks: "a".repeat(2001)}).success).toBe(false));
  it("rejects nonexistent work dates", () => expect(workerReportSchema.safeParse({...report, work_date: "2026-02-30"}).success).toBe(false));
  it("requires worker, project and retry identifiers", () => expect(workerReportSchema.safeParse({...report, submission_id: "", worker_id: "", project_id: ""}).success).toBe(false));
});