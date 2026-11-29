import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Retained for old clients: this endpoint must never perform outbound invitation sends.
export const emailProjectInvitations=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({invitationId:z.string().uuid(),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),page:z.number().int().min(0).max(25).default(0)}).parse(v)).handler(async({context})=>{
 const {data:allowed,error:roleError}=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"supervisor"});if(roleError || !allowed)throw new Error("Supervisor access required.");
 return {results:[],hasMore:false,status:"disabled" as const,message:"Invitations are shared by link only."};
});