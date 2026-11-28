CREATE OR REPLACE FUNCTION public.guard_workspace_record() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p_owner uuid; w_owner uuid; r public.work_receipts%ROWTYPE; paid numeric;
BEGIN
 IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION 'Historical records are immutable'; END IF;
 SELECT supervisor_id INTO p_owner FROM public.projects WHERE id = NEW.project_id;
 IF p_owner IS DISTINCT FROM NEW.supervisor_id THEN RAISE EXCEPTION 'Project ownership mismatch'; END IF;
 IF NEW.worker_id IS NOT NULL THEN SELECT supervisor_id INTO w_owner FROM public.workers WHERE id = NEW.worker_id; IF w_owner IS DISTINCT FROM p_owner THEN RAISE EXCEPTION 'Worker ownership mismatch'; END IF; END IF;
 IF TG_TABLE_NAME = 'financial_records' THEN
  IF NEW.kind = 'wage_payment' THEN
   SELECT * INTO r FROM public.work_receipts WHERE id = NEW.receipt_id FOR UPDATE;
   IF r.id IS NULL OR r.project_id <> NEW.project_id OR r.worker_id <> NEW.worker_id OR r.supervisor_id <> NEW.supervisor_id THEN RAISE EXCEPTION 'Payment must reference this worker''s confirmed receipt'; END IF;
   SELECT coalesce(sum(amount),0) INTO paid FROM public.financial_records WHERE receipt_id = r.id AND kind = 'wage_payment';
   IF paid + NEW.amount > r.earned_wages THEN RAISE EXCEPTION 'Payment exceeds the remaining confirmed wages'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE VIEW public.work_day_status WITH(security_invoker=true) AS
SELECT coalesce(s.project_id,w.project_id,r.project_id) AS project_id,coalesce(s.worker_id,w.worker_id,r.worker_id) AS worker_id,coalesce(s.work_date,w.work_date,r.work_date) AS work_date,coalesce(s.supervisor_id,w.supervisor_id,r.supervisor_id) AS supervisor_id,
s.hours AS supervisor_hours,w.hours AS worker_hours,s.attendance AS supervisor_attendance,w.attendance AS worker_attendance,s.tasks AS supervisor_tasks,w.tasks AS worker_tasks,r.id AS receipt_id,r.earned_wages,
CASE WHEN r.id IS NOT NULL THEN 'confirmed' WHEN s.id IS NULL OR w.id IS NULL THEN 'awaiting_confirmation' WHEN s.hours IS DISTINCT FROM w.hours OR s.attendance IS DISTINCT FROM w.attendance OR s.tasks IS DISTINCT FROM w.tasks THEN 'needs_clarification' ELSE 'awaiting_confirmation' END AS status
FROM (SELECT * FROM public.work_reports WHERE source='supervisor') s FULL JOIN (SELECT * FROM public.work_reports WHERE source='worker') w ON s.project_id=w.project_id AND s.worker_id=w.worker_id AND s.work_date=w.work_date
FULL JOIN public.work_receipts r ON r.project_id=coalesce(s.project_id,w.project_id) AND r.worker_id=coalesce(s.worker_id,w.worker_id) AND r.work_date=coalesce(s.work_date,w.work_date);
GRANT SELECT ON public.work_day_status TO authenticated,service_role;
CREATE OR REPLACE VIEW public.project_summaries WITH(security_invoker=true) AS
SELECT p.*, coalesce(w.worker_count,0) AS worker_count, coalesce(r.confirmed_attendance,0) AS confirmed_attendance, r.earned_wages AS actual_wage_expense, coalesce(q.pending_confirmations,0) AS pending_confirmations, coalesce(q.pending_reconciliation,0) AS pending_reconciliation, f.revenue, f.other_expense, f.wage_paid,
CASE WHEN r.earned_wages IS NOT NULL THEN r.earned_wages - coalesce(f.wage_paid,0) END AS pending_wages,
CASE WHEN p.expected_revenue IS NOT NULL AND p.projected_wage_cost IS NOT NULL AND p.projected_other_cost IS NOT NULL THEN p.expected_revenue - p.projected_wage_cost - p.projected_other_cost END AS projected_result,
CASE WHEN f.revenue IS NOT NULL AND (r.earned_wages IS NOT NULL OR f.other_expense IS NOT NULL) THEN f.revenue - coalesce(r.earned_wages,0) - coalesce(f.other_expense,0) END AS actual_result
FROM public.projects p
LEFT JOIN LATERAL(SELECT count(*) AS worker_count FROM public.project_workers WHERE project_id=p.id) w ON true
LEFT JOIN LATERAL(SELECT count(*) FILTER(WHERE attendance <> 'absent') AS confirmed_attendance,sum(earned_wages) AS earned_wages FROM public.work_receipts WHERE project_id=p.id) r ON true
LEFT JOIN LATERAL(SELECT sum(amount) FILTER(WHERE kind='revenue') AS revenue,sum(amount) FILTER(WHERE kind='expense') AS other_expense,sum(amount) FILTER(WHERE kind='wage_payment') AS wage_paid FROM public.financial_records WHERE project_id=p.id) f ON true
LEFT JOIN LATERAL(SELECT count(*) FILTER(WHERE status='awaiting_confirmation') AS pending_confirmations,count(*) FILTER(WHERE status='needs_clarification') AS pending_reconciliation FROM public.work_day_status WHERE project_id=p.id) q ON true;
CREATE OR REPLACE VIEW public.worker_summaries WITH(security_invoker=true) AS
SELECT w.id,w.supervisor_id,w.full_name,w.email,w.trade,w.preferred_language,w.daily_rate,w.created_at,(w.user_id IS NOT NULL) AS access_confirmed,
coalesce(a.project_ids,'{}'::uuid[]) AS project_ids,coalesce(a.project_names,'{}'::text[]) AS project_names,
r.earned_wages,CASE WHEN r.earned_wages IS NOT NULL THEN r.earned_wages-coalesce(f.paid,0) END AS pending_wages,
(SELECT attendance FROM public.work_receipts WHERE worker_id=w.id ORDER BY work_date DESC LIMIT 1) AS latest_attendance,
(SELECT max(work_date) FROM public.work_receipts WHERE worker_id=w.id) AS attendance_date
FROM public.workers w
LEFT JOIN LATERAL(SELECT array_agg(p.id ORDER BY p.name,p.id) AS project_ids,array_agg(p.name ORDER BY p.name,p.id) AS project_names FROM public.project_workers pw JOIN public.projects p ON p.id=pw.project_id WHERE pw.worker_id=w.id) a ON true
LEFT JOIN LATERAL(SELECT sum(earned_wages) AS earned_wages FROM public.work_receipts WHERE worker_id=w.id) r ON true
LEFT JOIN LATERAL(SELECT sum(amount) AS paid FROM public.financial_records WHERE worker_id=w.id AND kind='wage_payment') f ON true;