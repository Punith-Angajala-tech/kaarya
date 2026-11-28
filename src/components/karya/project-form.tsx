import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setAppStatus } from "@/lib/app-status";
import { Loader2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, projectSchema } from "@/lib/karya";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function NewProjectDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", location: "", start_date: "" });
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: async (values: typeof form) => {
      const { error: err } = await supabase.from("projects").insert({
        name: values.name,
        location: values.location,
        start_date: values.start_date || null,
      });
      if (err) throw new Error(friendlyError(err));
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["projects"] });
      setAppStatus("success", "Project created");
      setForm({ name: "", location: "", start_date: "" });
      setOpen(false);
    },
    onError: (e: Error) => { setAppStatus("error"); setError(e.message); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (create.isPending) return;
    const parsed = projectSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the form");
    setError(null);
    create.mutate(parsed.data);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="min-h-11"><Plus /> New project</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="p-name">Project name</Label>
            <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-loc">Site location</Label>
            <Input id="p-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-start">Start date</Label>
            <Input id="p-start" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />} Create project
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
