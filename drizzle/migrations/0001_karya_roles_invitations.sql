CREATE TYPE public.app_role AS ENUM ('supervisor', 'worker');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

ALTER TABLE public.workers ADD COLUMN user_id uuid;
CREATE UNIQUE INDEX workers_user_supervisor_idx ON public.workers (user_id, supervisor_id) WHERE user_id IS NOT NULL;
CREATE INDEX workers_user_idx ON public.workers (user_id);

CREATE OR REPLACE FUNCTION public.my_worker_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.workers WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.my_worker_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_worker_ids() TO authenticated, service_role;

DROP POLICY "Supervisors read own workers" ON public.workers;
CREATE POLICY "Supervisors and the worker read worker rows" ON public.workers FOR SELECT TO authenticated
  USING (supervisor_id = (select auth.uid()) OR user_id = (select auth.uid()));

DROP POLICY "Supervisors read own assignments" ON public.project_workers;
CREATE POLICY "Supervisors and assigned workers read assignments" ON public.project_workers FOR SELECT TO authenticated
  USING (supervisor_id = (select auth.uid()) OR worker_id IN (select public.my_worker_ids()));

DROP POLICY "Supervisors read own projects" ON public.projects;
CREATE POLICY "Supervisors and assigned workers read projects" ON public.projects FOR SELECT TO authenticated
  USING (supervisor_id = (select auth.uid())
    OR id IN (SELECT pw.project_id FROM public.project_workers pw WHERE pw.worker_id IN (select public.my_worker_ids())));

CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  supervisor_id uuid NOT NULL DEFAULT auth.uid(),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invitations_project_idx ON public.invitations (project_id, created_at DESC);
CREATE INDEX invitations_supervisor_idx ON public.invitations (supervisor_id);
GRANT SELECT, UPDATE ON public.invitations TO authenticated;
GRANT ALL ON public.invitations TO service_role;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own invitations" ON public.invitations FOR SELECT TO authenticated USING (supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors revoke own invitations" ON public.invitations FOR UPDATE TO authenticated
  USING (supervisor_id = (select auth.uid())) WITH CHECK (supervisor_id = (select auth.uid()));