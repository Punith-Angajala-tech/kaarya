import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Link2, Loader2, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { createInvitation } from "@/lib/access.functions";
import { setAppStatus } from "@/lib/app-status";
import { friendlyError } from "@/lib/karya";
import { deliverSavedInvitations,notifySavedSource } from "@/lib/notifications";
import { Button } from "@/components/ui/button";

export function InvitePanel({ projectId, active }: { projectId: string; active: boolean }) {
  const qc = useQueryClient();
  const create = useServerFn(createInvitation);
  const [link, setLink] = useState<string | null>(null);
  const [linkId, setLinkId] = useState<string | null>(null);
  const key = ["invitations", projectId];

  const list = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("invitations").select("id, expires_at, revoked_at, created_at")
        .eq("project_id", projectId).order("created_at", { ascending: false }).limit(10);
      if (error) throw new Error(friendlyError(error));
      return data;
    },
  });

  const make = useMutation({
    mutationFn: () => create({ data: { projectId, days: 7, replace: true } }),
    onSuccess: async (res) => {
      setLink(`${window.location.origin}/join?invite=${encodeURIComponent(res.token)}`);
      setLinkId(res.invitationId);
      void notifySavedSource("invitation",res.invitationId);
      void deliverSavedInvitations(res.invitationId,res.token);
      void qc.invalidateQueries({queryKey:["notifications"]});
      await qc.invalidateQueries({ queryKey: key });
      setAppStatus("success", "Invitation ready");
    },
    onError: (e: Error) => { setAppStatus("error"); toast.error(e.message); },
  });

  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(friendlyError(error));
      void notifySavedSource("invitation",id);
    },
    onSuccess: async (_, id) => { if (id === linkId) { setLink(null); setLinkId(null); } await qc.invalidateQueries({ queryKey: key }); setAppStatus("success", "Invitation revoked"); },
    onError: (e: Error) => { setAppStatus("error"); toast.error(e.message); },
  });

  const now = Date.now();
  return (
    <section className="space-y-4 border-t pt-5">
      <div>
        <h2 className="text-xl font-bold">Invite workers</h2>
      </div>
      <Button className="min-h-11" onClick={() => make.mutate()} disabled={make.isPending || revoke.isPending || list.isPending || !active}>
        {make.isPending ? <Loader2 className="animate-spin" /> : <Link2 />} {list.data?.length ? "Generate replacement invitation" : "Create 7-day invitation"}
      </Button>
      {!active && <p className="text-sm text-muted-foreground">Set the project to Active to invite workers.</p>}
      {active && !!list.data?.length && <p className="text-xs text-muted-foreground">A replacement revokes earlier active invitations.</p>}
      {link && (
        <div className="space-y-2 rounded-2xl bg-muted p-3">
          <p className="text-sm font-medium">Copy this link now. It won't be shown again.</p>
          <p className="break-all font-mono text-xs">{link}</p>
          <Button variant="secondary" className="min-h-11" onClick={async () => {
            try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed. Select the link and copy it."); }
          }}><Copy /> Copy link</Button>
        </div>
      )}
      {list.data && list.data.length > 0 && (
        <ul className="divide-y text-sm">
          {list.data.map((i) => {
            const state = i.revoked_at ? "Revoked" : new Date(i.expires_at).getTime() <= now ? "Expired" : "Active";
            return (
              <li key={i.id} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                <span className="min-w-0 break-words">
                  <span className="font-medium">{state}</span> · created {new Date(i.created_at).toLocaleDateString("en-IN")} · expires {new Date(i.expires_at).toLocaleDateString("en-IN")}
                </span>
                {state === "Active" && (
                  <Button variant="ghost" className="min-h-11" disabled={revoke.isPending} onClick={() => revoke.mutate(i.id)}><Ban /> Revoke</Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {list.isError && <p className="text-sm text-destructive">{list.error.message}</p>}
    </section>
  );
}
