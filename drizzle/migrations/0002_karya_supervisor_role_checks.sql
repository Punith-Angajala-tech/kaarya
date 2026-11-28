INSERT INTO public.user_roles (user_id, role)
SELECT DISTINCT u.id, 'supervisor'::public.app_role FROM auth.users u
ON CONFLICT (user_id, role) DO NOTHING;

DROP POLICY "Supervisors create own projects" ON public.projects;
CREATE POLICY "Supervisors create own projects" ON public.projects FOR INSERT TO authenticated
  WITH CHECK (supervisor_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'supervisor')));
DROP POLICY "Supervisors create own workers" ON public.workers;
CREATE POLICY "Supervisors create own workers" ON public.workers FOR INSERT TO authenticated
  WITH CHECK (supervisor_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'supervisor')));
DROP POLICY "Supervisors assign own workers" ON public.project_workers;
CREATE POLICY "Supervisors assign own workers" ON public.project_workers FOR INSERT TO authenticated WITH CHECK (
  supervisor_id = (select auth.uid())
  AND (select public.has_role((select auth.uid()), 'supervisor'))
  AND project_id IN (SELECT id FROM public.projects WHERE supervisor_id = (select auth.uid()))
  AND worker_id IN (SELECT id FROM public.workers WHERE supervisor_id = (select auth.uid()))
);