import { describe, expect, it } from "vitest";
import { completeProjectSchema, completeProjectRequestSchema } from "@/lib/karya";

const worker = (i: number) => ({ full_name: `Worker ${i}`, email: `worker${i}@example.com`, role: "Mason" });
const project = (count = 1) => ({ name: "School site", location: "Hyderabad", description: "Build a classroom", worker_count: count, budget: 50000, start_date: "2026-11-28", end_date: "2026-12-05", daily_hours: 8, daily_wage: 600, worker_category: "Mason", overtime_policy: "", break_schedule: "", perks: "", instructions: "", roster: Array.from({length: count}, (_, i) => worker(i)) });
describe("Complete project validation", () => {
  it.each([1, 5, 20, 100])("accepts a matching %i-worker roster", (n) => expect(completeProjectSchema.parse(project(n)).roster).toHaveLength(n));
  it("requires a nonempty project name", () => expect(completeProjectSchema.safeParse({...project(), name: " "}).success).toBe(false));
  it("requires a location", () => expect(completeProjectSchema.safeParse({...project(), location: ""}).success).toBe(false));
  it("requires a description", () => expect(completeProjectSchema.safeParse({...project(), description: ""}).success).toBe(false));
  it("rejects an end date before the start", () => expect(completeProjectSchema.safeParse({...project(), end_date: "2026-11-27"}).success).toBe(false));
  it("rejects nonexistent dates", () => expect(completeProjectSchema.safeParse({...project(), end_date: "2026-02-30"}).success).toBe(false));
  it("rejects more than 24 daily working hours", () => expect(completeProjectSchema.safeParse({...project(), daily_hours: 25}).success).toBe(false));
  it("rejects zero working hours", () => expect(completeProjectSchema.safeParse({...project(), daily_hours: 0}).success).toBe(false));
  it("rejects a negative daily wage", () => expect(completeProjectSchema.safeParse({...project(), daily_wage: -1}).success).toBe(false));
  it("rejects a negative budget", () => expect(completeProjectSchema.safeParse({...project(), budget: -1}).success).toBe(false));
  it("requires the declared count to match the roster", () => expect(completeProjectSchema.safeParse({...project(), worker_count: 5}).success).toBe(false));
  it("rejects an invalid registered email", () => expect(completeProjectSchema.safeParse({...project(), roster: [{...worker(0), email: "invalid"}]}).success).toBe(false));
  it("rejects duplicate emails regardless of case and whitespace", () => expect(completeProjectSchema.safeParse({...project(2), roster: [worker(0), {...worker(1), email: " WORKER0@EXAMPLE.COM "}]}).success).toBe(false));
  it("accepts explicit zero wage and budget", () => expect(completeProjectSchema.safeParse({...project(), daily_wage: 0, budget: 0}).success).toBe(true));
  it("does not interpret missing wages as zero", () => expect(completeProjectSchema.safeParse({...project(), daily_wage: ""}).success).toBe(false));
  it("requires an idempotency identifier and 32-byte invitation token", () => expect(completeProjectRequestSchema.safeParse({requestId: "bad", invitationToken: "short", project: project()}).success).toBe(false));
});