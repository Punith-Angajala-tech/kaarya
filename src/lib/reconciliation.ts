import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { workerReportSchema } from "./karya";
import { notifySavedSource } from "./notifications";

export const reconciliationStates = ["awaiting_worker_report", "awaiting_supervisor_report", "comparing", "matched", "discrepancy_detected", "awaiting_clarification", "awaiting_confirmation", "confirmed", "disputed", "resolved", "cancelled"] as const;
const exactNumber = (max: number) => z.union([z.number(), z.string().trim().min(1, "Enter an explicit number")]).transform(Number).pipe(z.number().finite().min(0).max(max).refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001, "Use up to two decimal places"));
export const workValuesSchema = z.object({attendance: z.enum(["present", "half_day", "absent"]), hours: exactNumber(24), overtime_hours: exactNumber(24), tasks: z.string().max(2000), agreed_conditions: z.string().max(2000)}).superRefine((v, ctx) => {
  if (v.overtime_hours > v.hours) ctx.addIssue({code: "custom", path: ["overtime_hours"], message: "Overtime cannot exceed total hours"});
  if (v.attendance === "absent" && (v.hours !== 0 || v.overtime_hours !== 0)) ctx.addIssue({code: "custom", path: ["hours"], message: "An absent day must have zero hours"});
  if (v.attendance !== "absent" && (v.hours <= 0 || !v.tasks.trim())) ctx.addIssue({code: "custom", path: ["tasks"], message: "Hours and completed tasks are required"});
});
export const agreementSchema = workValuesSchema.safeExtend({earned_wages: z.union([z.number(), z.string().trim().min(1, "Enter explicit agreed wages")]).pipe(exactNumber(999999999999)), wage_calculation: z.string().trim().min(1, "Explain the agreed wage calculation").max(2000)}).superRefine((v, ctx) => {
  if (v.attendance === "absent" && v.earned_wages !== 0) ctx.addIssue({code: "custom", path: ["earned_wages"], message: "An absent day must have zero earned wages"});
});
export type WorkValues = z.infer<typeof workValuesSchema>;
export type Agreement = z.infer<typeof agreementSchema>;
const differenceSchema = z.object({worker: z.unknown(), supervisor: z.unknown(), delta: z.number().optional()});
const rowSchema = z.object({id: z.string(), project_id: z.string(), worker_id: z.string(), work_date: z.string(), state: z.enum(reconciliationStates), revision: z.number(), differences: z.record(z.string(), differenceSchema), worker_report_id: z.string().nullable(), supervisor_report_id: z.string().nullable(), worker_values: workValuesSchema.nullable(), supervisor_values: workValuesSchema.nullable(), agreed_conditions: z.record(z.string(), z.unknown()), proposal: agreementSchema.nullable(), proposal_version: z.number(), supervisor_confirmed_at: z.string().nullable(), worker_confirmed_at: z.string().nullable(), cancel_supervisor_at: z.string().nullable(), cancel_worker_at: z.string().nullable(), receipt_id: z.string().nullable(), updated_at: z.string()});
export type ReconciliationRow = z.infer<typeof rowSchema>;
const listSchema = z.object({count: z.number(), rows: z.array(rowSchema.extend({project_name: z.string(), worker_name: z.string()}))});
const originalSchema = z.object({id: z.string(), source: z.string(), created_at: z.string(), actor_id: z.string().nullable(), attendance: z.string(), hours: z.number(), overtime_hours: z.number(), tasks: z.string(), agreed_conditions: z.string()});
const receiptSchema = z.object({id: z.string(),receipt_number: z.string().nullable(),work_date: z.string(),attendance: z.string(),hours: z.number(),overtime_hours: z.number().nullable(),tasks: z.string(),earned_wages: z.number(),wage_calculation: z.string().nullable(),agreed_conditions: z.record(z.string(), z.unknown()).nullable(),worker_report_id: z.string().nullable(),supervisor_report_id: z.string().nullable(),supervisor_confirmed_at: z.string(),worker_confirmed_at: z.string(),created_at: z.string(),receipt_snapshot: z.record(z.string(), z.unknown()).nullable()});
const detailSchema = z.object({record: rowSchema, party: z.enum(["worker", "supervisor"]), project_name: z.string(), worker_name: z.string(), original_worker: originalSchema.nullable(), original_supervisor: originalSchema.nullable(), event_count: z.number(), events: z.array(z.object({id: z.string(), actor_id: z.string().nullable(), party: z.string(), kind: z.string(), revision: z.number(), payload: z.record(z.string(), z.unknown()), created_at: z.string()})), receipt: receiptSchema.nullable(), paid: z.number()});
export type ReconciliationDetail = z.infer<typeof detailSchema>;
function failure(error: {code?: string; message?: string}) {
  return new Error(error.code === "40001" ? "This record changed. Refresh and review the latest values before continuing." : ["22023", "42501"].includes(error.code ?? "") ? error.message ?? "Check your details" : "The change could not be confirmed as saved. Keep your details and retry.");
}
export const reconciliationListQuery = (projectId = "", page = 0) => queryOptions({queryKey: ["reconciliation", "list", projectId, page], staleTime: 10_000, queryFn: async () => {
  const {data, error} = await supabase.rpc("reconciliation_list", {_page: page, ...(projectId ? {_project_id: projectId} : {})}); if (error) throw failure(error); return listSchema.parse(data);
}});
export async function getReconciliationDetail(id: string, page = 0) {
  const {data, error} = await supabase.rpc("reconciliation_detail", {_id: id, _event_page: page}); if (error) throw failure(error); return detailSchema.parse(data);
}
export const reconciliationDetailQuery = (id: string, page = 0) => queryOptions({queryKey: ["reconciliation", "detail", id, page], staleTime: 0, queryFn: () => getReconciliationDetail(id, page)});
export const reconciliationInboxQuery = (page = 0) => queryOptions({queryKey: ["reconciliation", "inbox", page], queryFn: async () => {
  const {data, error} = await supabase.rpc("reconciliation_inbox", {_page: page}); if (error) throw failure(error);
  return z.object({count: z.number(), rows: z.array(z.object({id: z.string(), reconciliation_id: z.string(), kind: z.string(), created_at: z.string(), project_id: z.string(), project_name: z.string(), worker_name: z.string(), work_date: z.string(), state: z.enum(reconciliationStates)}))}).parse(data);
}});
export const reconciliationRosterQuery = (projectId: string) => queryOptions({queryKey: ["reconciliation", "roster", projectId], queryFn: async () => {
  const {data, error} = await supabase.from("project_workers").select("worker_id, workers(full_name)").eq("project_id", projectId).order("created_at").limit(500);
  if (error) throw failure(error); return data.flatMap(row => row.workers ? [{id: row.worker_id, name: row.workers.full_name}] : []);
}});
export async function submitIndependentReport(input: unknown) {
  const report = workerReportSchema.parse(input); const {data, error} = await supabase.rpc("submit_reconciliation_report", {_request_id: report.submission_id, _report: report});
  if (error) throw failure(error); const saved=z.object({id: z.string(), replayed: z.boolean(), created_at: z.string()}).parse(data);void notifySavedSource("report",saved.id);return saved;
}
export type ReconciliationAction = "clarify" | "correct" | "propose" | "confirm" | "dispute" | "cancel";
export type ActionInput = {id: string; requestId: string; revision: number; action: ReconciliationAction; payload: {message?: string; reason?: string; values?: WorkValues | Agreement; proposal_version?: number}};
export async function actOnReconciliation(input: ActionInput) {
  const {data, error} = await supabase.rpc("reconciliation_action", {_id: input.id, _request_id: input.requestId, _expected_revision: input.revision, _action: input.action, _payload: input.payload});
  if (error) throw failure(error); const saved=z.object({id: z.string(), revision: z.number(), state: z.enum(reconciliationStates), receipt_id: z.string().nullable(), replayed: z.boolean()}).parse(data);void notifySavedSource("reconciliation",saved.id,saved.revision);return saved;
}
export function sharedReceiptText(detail: ReconciliationDetail) {
  const r = detail.receipt; if (!r) throw new Error("A shared receipt has not been issued");
  const snapshot = r.receipt_snapshot;
  return ["KARYA — Shared work receipt", `Receipt number: ${r.receipt_number ?? r.id}`, `Project: ${snapshot?.["project"] ?? detail.project_name}`, `Worker: ${snapshot?.["worker"] ?? detail.worker_name}`, `Work date: ${r.work_date}`, `Confirmed attendance: ${r.attendance}`, `Confirmed total hours: ${r.hours}`, `Confirmed overtime: ${r.overtime_hours ?? "Not recorded"}`, `Confirmed tasks: ${r.tasks}`, `Confirmed work conditions: ${detail.record.proposal?.agreed_conditions ?? "Not recorded"}`, `Agreed project conditions: ${JSON.stringify(r.agreed_conditions)}`, `Agreed wage calculation: ${r.wage_calculation ?? "Not recorded"}`, `Confirmed earned wages (INR): ${r.earned_wages}`, `Payments recorded (INR): ${detail.paid}`, `Pending wages (INR): ${Math.max(0, r.earned_wages-detail.paid)}`, `Payment status: ${detail.paid >= r.earned_wages ? "No wages outstanding" : detail.paid > 0 ? "Partially paid" : "No payments recorded"}`, `Payment information retrieved: ${new Date().toISOString()}`, `Worker original report: ${r.worker_report_id ?? detail.record.worker_report_id ?? "Legacy record"}`, `Supervisor original report: ${r.supervisor_report_id ?? detail.record.supervisor_report_id ?? "Legacy record"}`, `Worker confirmation: ${r.worker_confirmed_at}`, `Supervisor confirmation: ${r.supervisor_confirmed_at}`, `Worker account: ${snapshot?.["worker_account_id"] ?? "Legacy record"}`, `Supervisor account: ${snapshot?.["supervisor_account_id"] ?? "Legacy record"}`, `Generated: ${r.created_at}`, "This receipt records the parties' agreed information. It is not a legal guarantee or independent proof of events."].join("\n");
}
export function downloadSharedReceipt(detail: ReconciliationDetail) {
  const text = sharedReceiptText(detail); const url = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
  const link = document.createElement("a"); link.href = url; link.download = `${detail.receipt?.receipt_number ?? "KARYA-receipt"}.txt`; link.click(); URL.revokeObjectURL(url);
}