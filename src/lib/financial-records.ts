import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { financialSchema, friendlyError } from "./karya";

export const financialSubmissionSchema = z.object({
  requestId: z.string().uuid(),
  projectId: z.string().uuid(),
  record: financialSchema.extend({worker_id: z.string().uuid().nullable(), receipt_id: z.string().uuid().nullable()}),
});

export async function saveFinancialSubmission(input: unknown) {
  const value = financialSubmissionSchema.parse(input);
  const { data, error } = await supabase.rpc("append_financial_record", {
    _request_id: value.requestId,
    _project_id: value.projectId,
    _record: value.record,
  });
  if (error) throw new Error(friendlyError(error));
  return z.object({id: z.string().uuid(), replayed: z.boolean()}).parse(data);
}