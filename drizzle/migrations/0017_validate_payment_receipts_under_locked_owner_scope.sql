CREATE OR REPLACE FUNCTION public.guard_workspace_record() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p_owner uuid; w_owner uuid; r public.work_receipts%ROWTYPE; paid numeric;
BEGIN
 IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION 'Historical records are immutable'; END IF;
 SELECT supervisor_id INTO p_owner FROM public.projects WHERE id = NEW.project_id;
 IF p_owner IS NULL OR p_owner IS DISTINCT FROM NEW.supervisor_id THEN RAISE EXCEPTION 'Project ownership mismatch'; END IF;
 IF TG_TABLE_NAME='financial_records' AND (auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_owner OR NOT public.has_role(auth.uid(),'supervisor')) THEN RAISE EXCEPTION 'Supervisor ownership required' USING ERRCODE='42501'; END IF;
 IF NEW.worker_id IS NOT NULL THEN SELECT supervisor_id INTO w_owner FROM public.workers WHERE id=NEW.worker_id;IF w_owner IS DISTINCT FROM p_owner THEN RAISE EXCEPTION 'Worker ownership mismatch';END IF;END IF;
 IF TG_TABLE_NAME='financial_records' AND NEW.kind='wage_payment' THEN
 SELECT * INTO r FROM public.work_receipts WHERE id=NEW.receipt_id FOR UPDATE;
 IF r.id IS NULL OR r.project_id<>NEW.project_id OR r.worker_id<>NEW.worker_id OR r.supervisor_id<>NEW.supervisor_id THEN RAISE EXCEPTION 'Payment must reference this worker''s confirmed receipt'; END IF;
 SELECT coalesce(sum(amount),0) INTO paid FROM public.financial_records WHERE receipt_id=r.id AND kind='wage_payment';
 IF paid+NEW.amount>r.earned_wages THEN RAISE EXCEPTION 'Payment exceeds the remaining confirmed wages'; END IF;
 END IF; RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_workspace_record() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_workspace_record() TO service_role;