CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supervisor_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 200),
  start_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_supervisor_created_idx ON public.projects (supervisor_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own projects" ON public.projects FOR SELECT TO authenticated USING (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors create own projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors update own projects" ON public.projects FOR UPDATE TO authenticated USING (supervisor_id = (select auth.uid())) WITH CHECK (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors delete own projects" ON public.projects FOR DELETE TO authenticated USING (supervisor_id = (select auth.uid()));

CREATE TABLE public.workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supervisor_id uuid NOT NULL DEFAULT auth.uid(),
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  phone text NOT NULL DEFAULT '' CHECK (phone = '' OR phone ~ '^[0-9+ ]{10,15}$'),
  email text NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('te','hi','ta','en')),
  trade text NOT NULL DEFAULT '' CHECK (char_length(trade) <= 80),
  daily_rate numeric(10,2) NOT NULL CHECK (daily_rate >= 0 AND daily_rate <= 100000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supervisor_id, email)
);
CREATE INDEX workers_supervisor_created_idx ON public.workers (supervisor_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workers TO authenticated;
GRANT ALL ON public.workers TO service_role;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own workers" ON public.workers FOR SELECT TO authenticated USING (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors create own workers" ON public.workers FOR INSERT TO authenticated WITH CHECK (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors update own workers" ON public.workers FOR UPDATE TO authenticated USING (supervisor_id = (select auth.uid())) WITH CHECK (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors delete own workers" ON public.workers FOR DELETE TO authenticated USING (supervisor_id = (select auth.uid()));

CREATE TABLE public.project_workers (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  supervisor_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, worker_id)
);
CREATE INDEX project_workers_worker_idx ON public.project_workers (worker_id);
CREATE INDEX project_workers_supervisor_idx ON public.project_workers (supervisor_id);
GRANT SELECT, INSERT, DELETE ON public.project_workers TO authenticated;
GRANT ALL ON public.project_workers TO service_role;
ALTER TABLE public.project_workers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own assignments" ON public.project_workers FOR SELECT TO authenticated USING (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors assign own workers" ON public.project_workers FOR INSERT TO authenticated WITH CHECK (
  supervisor_id = (select auth.uid())
  AND project_id IN (SELECT id FROM public.projects WHERE supervisor_id = (select auth.uid()))
  AND worker_id IN (SELECT id FROM public.workers WHERE supervisor_id = (select auth.uid()))
);
CREATE POLICY "Supervisors unassign own workers" ON public.project_workers FOR DELETE TO authenticated USING (supervisor_id = (select auth.uid()));