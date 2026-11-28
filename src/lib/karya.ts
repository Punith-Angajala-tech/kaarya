import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const LANGUAGES = [
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "en", label: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(120),
  location: z.string().trim().max(200),
  start_date: z.string().trim(),
});

export const workerSchema = z.object({
  full_name: z.string().trim().min(2, "Name needs at least 2 characters").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[0-9+ ]{10,15}$/.test(v), "Phone must be 10–15 digits"),
  trade: z.string().trim().max(80),
  preferred_language: z.enum(["te", "hi", "ta", "en"]),
  daily_rate: z.coerce.number().min(0, "Wage cannot be negative").max(100000, "Wage looks too high"),
});

export function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

/** Turn a database error into a message a supervisor can act on. */
export function friendlyError(err: { message?: string; code?: string } | null | undefined) {
  if (!err) return "Something went wrong. Please try again.";
  if (err.code === "23505") return "A worker with this email is already registered.";
  if (err.code === "23514") return "Some details are not valid. Please check the form.";
  return err.message ?? "Something went wrong. Please try again.";
}

export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, location, start_date, status, created_at, project_workers(count)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

export const workersQuery = () =>
  queryOptions({
    queryKey: ["workers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workers")
        .select("id, full_name, email, phone, trade, preferred_language, daily_rate, created_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

export const projectQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["projects", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, location, start_date, status, created_at, project_workers(worker_id)")
        .eq("id", projectId)
        .maybeSingle();
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });
