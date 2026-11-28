import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, workerReportSchema } from "@/lib/karya";
import { z } from "zod";

/** The signed-in worker's own records; RLS limits rows to workers linked to this account. */
export const myWorkerQuery = () =>
  queryOptions({
    queryKey: ["me", "worker"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("workers")
        .select("id, full_name, email, phone, trade, preferred_language, daily_rate")
        .eq("user_id", uid).order("created_at").limit(100);
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

const workerSchema = z.object({id: z.string(), full_name: z.string(), email: z.string(), phone: z.string(), trade: z.string(), preferred_language: z.enum(["te", "hi", "ta", "en"])});
const assignedProjectSchema = z.object({project_id: z.string(), worker_id: z.string(), name: z.string(), location: z.string(), status: z.string(), start_date: z.string().nullable(), end_date: z.string().nullable(), daily_hours: z.number().nullable(), daily_wage: z.number().nullable(), project_role: z.string().nullable(), overtime_policy: z.string().nullable(), break_schedule: z.string().nullable(), perks: z.string().nullable(), instructions: z.string().nullable()});
export type WorkerProject = z.infer<typeof assignedProjectSchema>;
const workspaceSchema = z.object({workers: z.array(workerSchema), projects: z.array(assignedProjectSchema), project_count: z.number(), confirmed_days: z.number(), confirmed_hours: z.number().nullable(), earned: z.number().nullable(), paid: z.number().nullable(), awaiting: z.number(), clarification: z.number()});
export const workerWorkspaceQuery = (page = 0) => queryOptions({queryKey: ["worker", "workspace", page], staleTime: 15_000, queryFn: async () => {
  const {data, error} = await supabase.rpc("worker_workspace", {_page: page});
  if (error) throw new Error("Could not load your work records. Check your connection and try again.");
  return workspaceSchema.parse(data);
}});
const historyRowSchema = z.object({id: z.string(), kind: z.enum(["report", "receipt", "payment"]), created_at: z.string(), work_date: z.string(), project_id: z.string(), worker_id: z.string(), project_name: z.string(), attendance: z.string().nullable(), hours: z.number().nullable(), overtime_hours: z.number().nullable(), tasks: z.string(), amount: z.number().nullable(), source: z.string(), status: z.string().nullable()});
export type WorkerHistoryRow = z.infer<typeof historyRowSchema>;
export type WorkerHistoryKind = "all" | "report" | "receipt" | "payment" | "notification";
export const workerHistoryQuery = (kind: WorkerHistoryKind = "all", page = 0) => queryOptions({queryKey: ["worker", "history", kind, page], queryFn: async () => {
  const {data, error} = await supabase.rpc("worker_history", {_kind: kind, _page: page});
  if (error) throw new Error("Could not load your history. Check your connection and try again.");
  return z.object({count: z.number(), rows: z.array(historyRowSchema)}).parse(data);
}});
export async function saveWorkerReport(input: unknown) {
  const report = workerReportSchema.parse(input);
  const {data, error} = await supabase.rpc("submit_worker_report", {_submission_id: report.submission_id, _worker_id: report.worker_id, _project_id: report.project_id, _work_date: report.work_date, _attendance: report.attendance, _hours: report.hours, _overtime: report.overtime_hours, _tasks: report.tasks});
  if (error) throw new Error(error.code === "22023" ? error.message : "Your report could not be confirmed as saved. Keep these details and retry when connected.");
  return z.object({id: z.string(), created_at: z.string(), replayed: z.boolean()}).parse(data);
}
