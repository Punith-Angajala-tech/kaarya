CREATE FUNCTION public.has_current_worker_assignment(_project uuid, _worker uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'worker') AND EXISTS (
 SELECT 1 FROM public.project_workers pw JOIN public.workers w ON w.id=pw.worker_id
 WHERE pw.project_id=_project AND pw.worker_id=_worker AND w.user_id=auth.uid() AND w.supervisor_id=pw.supervisor_id
 );
$$;
REVOKE ALL ON FUNCTION public.has_current_worker_assignment(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_current_worker_assignment(uuid,uuid) TO authenticated,service_role;

ALTER POLICY "Read own work reports" ON public.work_reports TO authenticated USING (supervisor_id=(select auth.uid()) OR public.has_current_worker_assignment(project_id,worker_id));
ALTER POLICY "Read own shared receipts" ON public.work_receipts TO authenticated USING (supervisor_id=(select auth.uid()) OR public.has_current_worker_assignment(project_id,worker_id));
ALTER POLICY "Owners and paid workers read financial records" ON public.financial_records TO authenticated USING (supervisor_id=(select auth.uid()) OR (kind='wage_payment' AND public.has_current_worker_assignment(project_id,worker_id)));
ALTER POLICY "Parties read their reconciliation" ON public.reconciliations TO authenticated USING (supervisor_id=(select auth.uid()) OR public.has_current_worker_assignment(project_id,worker_id));
ALTER POLICY "Read own reconciliation notifications" ON public.reconciliation_notifications TO authenticated USING (recipient_id=(select auth.uid()) AND reconciliation_id IN (select id from public.reconciliations));
ALTER POLICY "Read own notification centre" ON public.app_notifications TO authenticated USING (recipient_id=(select auth.uid()) AND ((select public.has_role((select auth.uid()),'supervisor')) OR EXISTS(select 1 FROM public.project_workers pw JOIN public.workers w ON w.id=pw.worker_id WHERE pw.project_id=app_notifications.project_id AND w.user_id=(select auth.uid()))));
ALTER POLICY "Mark own notifications read" ON public.app_notifications TO authenticated USING (recipient_id=(select auth.uid()) AND ((select public.has_role((select auth.uid()),'supervisor')) OR EXISTS(select 1 FROM public.project_workers pw JOIN public.workers w ON w.id=pw.worker_id WHERE pw.project_id=app_notifications.project_id AND w.user_id=(select auth.uid())))) WITH CHECK (recipient_id=(select auth.uid()));

CREATE OR REPLACE FUNCTION public.reconciliation_party(_record public.reconciliations) RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to review this work' USING ERRCODE='42501'; END IF;
 IF uid=_record.supervisor_id AND public.has_role(uid,'supervisor') THEN RETURN 'supervisor'; END IF;
 IF uid IS DISTINCT FROM _record.supervisor_id AND public.has_current_worker_assignment(_record.project_id,_record.worker_id) THEN RETURN 'worker'; END IF;
 RAISE EXCEPTION 'This work record is not yours or project access was removed' USING ERRCODE='42501';
END $$;

-- Preserve the existing DTO shapes and calculations; add assignment checks to every record branch.
DO $migration$
DECLARE definition text; updated text;
BEGIN
 definition:=pg_get_functiondef('public.reconciliation_list(uuid,integer)'::regprocedure);
 updated:=replace(definition,'w.user_id=uid AND uid<>r.supervisor_id AND public.has_role(uid,''worker'')','w.user_id=uid AND uid<>r.supervisor_id AND public.has_current_worker_assignment(r.project_id,r.worker_id)');
 IF updated=definition THEN RAISE EXCEPTION 'Expected reconciliation list guard not found'; END IF; EXECUTE updated;
 definition:=pg_get_functiondef('public.reconciliation_inbox(integer)'::regprocedure);
 updated:=replace(definition,'w.user_id=uid AND public.has_role(uid,''worker'')','w.user_id=uid AND public.has_current_worker_assignment(r.project_id,r.worker_id)');
 IF updated=definition THEN RAISE EXCEPTION 'Expected reconciliation inbox guard not found'; END IF; EXECUTE updated;
 definition:=pg_get_functiondef('public.worker_history(text,integer)'::regprocedure);
 updated:=replace(definition,'JOIN own_workers w ON w.id=r.worker_id','JOIN own_workers w ON w.id=r.worker_id AND public.has_current_worker_assignment(r.project_id,r.worker_id)');
 updated:=replace(updated,'JOIN own_workers w ON w.id=f.worker_id','JOIN own_workers w ON w.id=f.worker_id AND public.has_current_worker_assignment(f.project_id,f.worker_id)');
 IF updated=definition THEN RAISE EXCEPTION 'Expected worker history guards not found'; END IF; EXECUTE updated;
 definition:=pg_get_functiondef('public.worker_workspace(integer)'::regprocedure);
 updated:=replace(definition,'JOIN public.workers w ON w.id=r.worker_id WHERE w.user_id=uid','JOIN public.workers w ON w.id=r.worker_id WHERE w.user_id=uid AND public.has_current_worker_assignment(r.project_id,r.worker_id)');
 updated:=replace(updated,'JOIN public.workers w ON w.id=f.worker_id WHERE w.user_id=uid','JOIN public.workers w ON w.id=f.worker_id WHERE w.user_id=uid AND public.has_current_worker_assignment(f.project_id,f.worker_id)');
 updated:=replace(updated,'JOIN public.workers w ON w.id=s.worker_id WHERE w.user_id=uid','JOIN public.workers w ON w.id=s.worker_id WHERE w.user_id=uid AND public.has_current_worker_assignment(s.project_id,s.worker_id)');
 IF updated=definition THEN RAISE EXCEPTION 'Expected worker workspace guards not found'; END IF; EXECUTE updated;

 -- Serialize worker writes with unassignment: once removal commits, no later worker action can proceed.
 definition:=pg_get_functiondef('public.reconciliation_action(uuid,uuid,integer,text,jsonb)'::regprocedure);
 updated:=replace(definition,'party:=public.reconciliation_party(r);','party:=public.reconciliation_party(r);IF party=''worker'' THEN PERFORM 1 FROM public.project_workers WHERE project_id=r.project_id AND worker_id=r.worker_id FOR KEY SHARE;IF NOT FOUND THEN RAISE EXCEPTION ''Project access was removed'' USING ERRCODE=''42501'';END IF;END IF;');
 IF updated=definition THEN RAISE EXCEPTION 'Expected reconciliation action guard not found'; END IF; EXECUTE updated;
 definition:=pg_get_functiondef('public.submit_reconciliation_report(uuid,jsonb)'::regprocedure);
 updated:=replace(definition,'IF party IS NULL THEN RAISE EXCEPTION ''You cannot submit this report'' USING ERRCODE=''42501'';END IF;','IF party IS NULL THEN RAISE EXCEPTION ''You cannot submit this report'' USING ERRCODE=''42501'';END IF;IF party=''worker'' THEN PERFORM 1 FROM public.project_workers WHERE project_id=pid AND worker_id=wid FOR KEY SHARE;IF NOT FOUND THEN RAISE EXCEPTION ''Project access was removed'' USING ERRCODE=''42501'';END IF;END IF;');
 IF updated=definition THEN RAISE EXCEPTION 'Expected independent report guard not found'; END IF; EXECUTE updated;
 definition:=pg_get_functiondef('public.submit_worker_report(uuid,uuid,uuid,date,text,numeric,numeric,text)'::regprocedure);
 updated:=replace(definition,'IF NOT FOUND THEN RAISE EXCEPTION ''This project is not assigned to you'' USING ERRCODE=''42501''; END IF;','IF NOT FOUND THEN RAISE EXCEPTION ''This project is not assigned to you'' USING ERRCODE=''42501''; END IF; PERFORM 1 FROM public.project_workers WHERE project_id=_project_id AND worker_id=_worker_id FOR KEY SHARE; IF NOT FOUND THEN RAISE EXCEPTION ''Project access was removed'' USING ERRCODE=''42501''; END IF;');
 IF updated=definition THEN RAISE EXCEPTION 'Expected worker report guard not found'; END IF; EXECUTE updated;
END $migration$;
COMMENT ON FUNCTION public.has_current_worker_assignment(uuid,uuid) IS 'Caller-scoped current project membership; removal revokes worker record reads and actions without deleting history.';