ALTER TABLE public.financial_records ADD COLUMN submission_id uuid;
CREATE UNIQUE INDEX financial_records_supervisor_submission_idx ON public.financial_records(supervisor_id,submission_id) WHERE submission_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.append_financial_record(_request_id uuid,_project_id uuid,_record jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE owner_id uuid:=auth.uid(); existing public.financial_records%ROWTYPE; saved_id uuid; k text; a numeric; d date; detail text; w uuid; r uuid; canonical jsonb;
BEGIN
 IF owner_id IS NULL OR NOT public.has_role(owner_id,'supervisor') THEN RAISE EXCEPTION 'Supervisor access required' USING ERRCODE='42501';END IF;
 IF _request_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.projects WHERE id=_project_id AND supervisor_id=owner_id) THEN RAISE EXCEPTION 'Project ownership required' USING ERRCODE='42501';END IF;
 IF jsonb_typeof(_record) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid financial record' USING ERRCODE='22023';END IF;
 k:=_record->>'kind';a:=(_record->>'amount')::numeric;d:=(_record->>'recorded_on')::date;detail:=btrim(_record->>'description');w:=nullif(_record->>'worker_id','')::uuid;r:=nullif(_record->>'receipt_id','')::uuid;
 IF k IS NULL OR k NOT IN('revenue','expense','wage_payment') OR a IS NULL OR a<=0 OR a>999999999999 OR round(a,2)<>a OR d IS NULL OR detail IS NULL OR length(detail)<2 OR length(detail)>500 THEN RAISE EXCEPTION 'Invalid financial record' USING ERRCODE='22023';END IF;
 IF k='wage_payment' AND (w IS NULL OR r IS NULL) THEN RAISE EXCEPTION 'Choose a confirmed work receipt' USING ERRCODE='22023';END IF;
 IF k<>'wage_payment' AND (w IS NOT NULL OR r IS NOT NULL) THEN RAISE EXCEPTION 'Only wage payments reference a worker receipt' USING ERRCODE='22023';END IF;
 canonical:=jsonb_build_object('project_id',_project_id,'kind',k,'amount',a,'recorded_on',d,'description',detail,'worker_id',w,'receipt_id',r);
 PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text||':'||_request_id::text,0));
 SELECT * INTO existing FROM public.financial_records WHERE supervisor_id=owner_id AND submission_id=_request_id;
 IF existing.id IS NOT NULL THEN
 IF jsonb_build_object('project_id',existing.project_id,'kind',existing.kind,'amount',existing.amount,'recorded_on',existing.recorded_on,'description',existing.description,'worker_id',existing.worker_id,'receipt_id',existing.receipt_id) IS DISTINCT FROM canonical THEN RAISE EXCEPTION 'This submission already saved different details. Start a new record.' USING ERRCODE='22023';END IF;
 RETURN jsonb_build_object('id',existing.id,'replayed',true);
 END IF;
 INSERT INTO public.financial_records(supervisor_id,project_id,worker_id,receipt_id,kind,amount,recorded_on,description,submission_id) VALUES(owner_id,_project_id,w,r,k,a,d,detail,_request_id) RETURNING id INTO saved_id;
 RETURN jsonb_build_object('id',saved_id,'replayed',false);
END $$;
REVOKE EXECUTE ON FUNCTION public.append_financial_record(uuid,uuid,jsonb) FROM public,anon;GRANT EXECUTE ON FUNCTION public.append_financial_record(uuid,uuid,jsonb) TO authenticated,service_role;