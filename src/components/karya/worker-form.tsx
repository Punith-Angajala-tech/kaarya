import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setAppStatus } from "@/lib/app-status";
import { Loader2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, LANGUAGES, workerSchema, type LanguageCode } from "@/lib/karya";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const empty = { full_name: "", email: "", phone: "", trade: "", preferred_language: "te" as LanguageCode, daily_rate: "" };

export function NewWorkerDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: async (values: ReturnType<typeof workerSchema.parse>) => {
      const { error: err } = await supabase.from("workers").insert(values);
      if (err) throw new Error(friendlyError(err));
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["workers"] }), qc.invalidateQueries({ queryKey: ["workspace"] })]);
      setAppStatus("success", "Worker registered");
      setForm(empty);
      setOpen(false);
    },
    onError: (e: Error) => { setAppStatus("error"); setError(e.message); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (create.isPending) return;
    if (form.daily_rate.trim() === "") return setError("Enter the daily wage");
    const parsed = workerSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the form");
    setError(null);
    create.mutate(parsed.data);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="min-h-11"><UserPlus /> Register worker</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Register worker</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="w-name">Full name</Label>
            <Input id="w-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="w-email">Email (used for their sign-in code)</Label>
            <Input id="w-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="w-phone">Phone (optional)</Label>
              <Input id="w-phone" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="w-trade">Trade (optional)</Label>
              <Input id="w-trade" placeholder="Mason, helper…" value={form.trade} onChange={(e) => setForm({ ...form, trade: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="w-lang">Language</Label>
              <Select value={form.preferred_language} onValueChange={(v) => setForm({ ...form, preferred_language: v as LanguageCode })}>
                <SelectTrigger id="w-lang"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="w-rate">Daily wage (₹)</Label>
              <Input id="w-rate" inputMode="decimal" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} />
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />} Register worker
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
