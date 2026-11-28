import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/karya";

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
        .select("id, full_name, email, phone, trade, preferred_language, daily_rate, project_workers(projects(id, name, location, status))")
        .eq("user_id", uid);
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });
