ALTER TABLE public.projects ADD COLUMN end_date date, ADD COLUMN budget numeric(14,2) CHECK(budget >= 0), ADD COLUMN projected_wage_cost numeric(14,2) CHECK(projected_wage_cost >= 0), ADD COLUMN projected_other_cost numeric(14,2) CHECK(projected_other_cost >= 0), ADD COLUMN expected_revenue numeric(14,2) CHECK(expected_revenue >= 0);
ALTER TABLE public.projects ADD CONSTRAINT projects_date_order CHECK(end_date IS NULL OR start_date IS NULL OR end_date >= start_date);
CREATE INDEX projects_deadline_idx ON public.projects(supervisor_id,end_date) WHERE status <> 'completed';

CREATE TABLE public.work_reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supervisor_id uuid NOT NULL, project_id uuid NOT NULL REFERENCES public.projects(id), worker_id uuid NOT NULL REFERENCES public.workers(id), work_date date NOT NULL, source text NOT NULL CHECK(source IN ('supervisor','worker')), attendance text NOT NULL CHECK(attendance IN ('present','absent','half_day')), hours numeric(5,2) NOT NULL CHECK(hours BETWEEN 0 AND 24), tasks text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(project_id,worker_id,work_date,source));
GRANT SELECT ON public.work_reports TO authenticated; GRANT ALL ON public.work_reports TO service_role;
ALTER TABLE public.work_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own work reports" ON public.work_reports FOR SELECT TO authenticated USING(supervisor_id = (select auth.uid()) OR worker_id IN (select public.my_worker_ids()));
CREATE INDEX work_reports_project_date_idx ON public.work_reports(project_id,work_date DESC);
CREATE INDEX work_reports_worker_idx ON public.work_reports(worker_id,work_date DESC);
CREATE INDEX work_reports_owner_idx ON public.work_reports(supervisor_id);

CREATE TABLE public.work_receipts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supervisor_id uuid NOT NULL, project_id uuid NOT NULL REFERENCES public.projects(id), worker_id uuid NOT NULL REFERENCES public.workers(id), work_date date NOT NULL, attendance text NOT NULL CHECK(attendance IN ('present','absent','half_day')), hours numeric(5,2) NOT NULL CHECK(hours BETWEEN 0 AND 24), tasks text NOT NULL DEFAULT '', earned_wages numeric(14,2) NOT NULL CHECK(earned_wages >= 0), supervisor_confirmed_at timestamptz NOT NULL, worker_confirmed_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(project_id,worker_id,work_date));
GRANT SELECT ON public.work_receipts TO authenticated; GRANT ALL ON public.work_receipts TO service_role;
ALTER TABLE public.work_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own shared receipts" ON public.work_receipts FOR SELECT TO authenticated USING(supervisor_id = (select auth.uid()) OR worker_id IN (select public.my_worker_ids()));
CREATE INDEX work_receipts_project_date_idx ON public.work_receipts(project_id,work_date DESC);
CREATE INDEX work_receipts_worker_idx ON public.work_receipts(worker_id,work_date DESC);
CREATE INDEX work_receipts_owner_idx ON public.work_receipts(supervisor_id);

CREATE TABLE public.financial_records(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supervisor_id uuid NOT NULL DEFAULT auth.uid(), project_id uuid NOT NULL REFERENCES public.projects(id), worker_id uuid REFERENCES public.workers(id), receipt_id uuid REFERENCES public.work_receipts(id), kind text NOT NULL CHECK(kind IN ('revenue','expense','wage_payment')), amount numeric(14,2) NOT NULL CHECK(amount > 0), recorded_on date NOT NULL, description text NOT NULL CHECK(char_length(description) BETWEEN 2 AND 500), created_at timestamptz NOT NULL DEFAULT now(), CHECK((kind = 'wage_payment' AND worker_id IS NOT NULL AND receipt_id IS NOT NULL) OR (kind <> 'wage_payment' AND worker_id IS NULL AND receipt_id IS NULL)));
GRANT SELECT,INSERT ON public.financial_records TO authenticated; GRANT ALL ON public.financial_records TO service_role;
ALTER TABLE public.financial_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own financial records" ON public.financial_records FOR SELECT TO authenticated USING(supervisor_id = (select auth.uid()));
CREATE POLICY "Supervisors append financial records" ON public.financial_records FOR INSERT TO authenticated WITH CHECK(supervisor_id = (select auth.uid()) AND (select public.has_role((select auth.uid()),'supervisor')) AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.supervisor_id = (select auth.uid()) AND p.status <> 'completed'));
CREATE INDEX financial_records_project_idx ON public.financial_records(project_id,recorded_on DESC);
CREATE INDEX financial_records_owner_idx ON public.financial_records(supervisor_id,created_at DESC);
CREATE INDEX financial_records_worker_idx ON public.financial_records(worker_id);
CREATE INDEX financial_records_receipt_idx ON public.financial_records(receipt_id);

CREATE TABLE public.project_activity(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supervisor_id uuid NOT NULL, project_id uuid NOT NULL REFERENCES public.projects(id), description text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.project_activity TO authenticated; GRANT ALL ON public.project_activity TO service_role;
ALTER TABLE public.project_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Supervisors read own activity" ON public.project_activity FOR SELECT TO authenticated USING(supervisor_id = (select auth.uid()));
CREATE INDEX project_activity_owner_idx ON public.project_activity(supervisor_id,created_at DESC);
CREATE INDEX project_activity_project_idx ON public.project_activity(project_id,created_at DESC);

CREATE TABLE public.supervisor_preferences(supervisor_id uuid PRIMARY KEY DEFAULT auth.uid(), preferred_language text NOT NULL DEFAULT 'en' CHECK(preferred_language IN ('en','te','hi','ta')));
GRANT SELECT,INSERT,UPDATE ON public.supervisor_preferences TO authenticated; GRANT ALL ON public.supervisor_preferences TO service_role;
ALTER TABLE public.supervisor_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own preferences" ON public.supervisor_preferences FOR SELECT TO authenticated USING(supervisor_id = (select auth.uid()));
CREATE POLICY "Create own preferences" ON public.supervisor_preferences FOR INSERT TO authenticated WITH CHECK(supervisor_id = (select auth.uid()) AND (select public.has_role((select auth.uid()),'supervisor')));
CREATE POLICY "Update own preferences" ON public.supervisor_preferences FOR UPDATE TO authenticated USING(supervisor_id = (select auth.uid())) WITH CHECK(supervisor_id = (select auth.uid()));

CREATE FUNCTION public.guard_workspace_record() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p_owner uuid; w_owner uuid; r public.work_receipts%ROWTYPE; paid numeric;
BEGIN
 IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION 'Historical records are immutable'; END IF;
 SELECT supervisor_id INTO p_owner FROM public.projects WHERE id = NEW.project_id;
 IF p_owner IS DISTINCT FROM NEW.supervisor_id THEN RAISE EXCEPTION 'Project ownership mismatch'; END IF;
 IF NEW.worker_id IS NOT NULL THEN
  SELECT supervisor_id INTO w_owner FROM public.workers WHERE id = NEW.worker_id;
  IF w_owner IS DISTINCT FROM p_owner THEN RAISE EXCEPTION 'Worker ownership mismatch'; END IF;
 END IF;
 IF TG_TABLE_NAME = 'financial_records' AND NEW.kind = 'wage_payment' THEN
  SELECT * INTO r FROM public.work_receipts WHERE id = NEW.receipt_id FOR UPDATE;
  IF r.id IS NULL OR r.project_id <> NEW.project_id OR r.worker_id <> NEW.worker_id OR r.supervisor_id <> NEW.supervisor_id THEN RAISE EXCEPTION 'Payment must reference this worker''s confirmed receipt'; END IF;
  SELECT coalesce(sum(amount),0) INTO paid FROM public.financial_records WHERE receipt_id = r.id AND kind = 'wage_payment';
  IF paid + NEW.amount > r.earned_wages THEN RAISE EXCEPTION 'Payment exceeds the remaining confirmed wages'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_financial_records BEFORE INSERT OR UPDATE OR DELETE ON public.financial_records FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_record();
CREATE TRIGGER guard_work_reports BEFORE INSERT OR UPDATE OR DELETE ON public.work_reports FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_record();
CREATE TRIGGER guard_work_receipts BEFORE INSERT OR UPDATE OR DELETE ON public.work_receipts FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_record();

CREATE FUNCTION public.record_workspace_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid uuid; msg text;
BEGIN
 IF TG_TABLE_NAME = 'projects' THEN
  pid := NEW.id;
  msg := CASE WHEN TG_OP = 'INSERT' THEN 'Project created' WHEN NEW.status IS DISTINCT FROM OLD.status THEN 'Project status changed to ' || NEW.status ELSE 'Project overview updated' END;
 ELSIF TG_TABLE_NAME = 'financial_records' THEN pid := NEW.project_id; msg := CASE NEW.kind WHEN 'revenue' THEN 'Revenue recorded' WHEN 'expense' THEN 'Expense recorded' ELSE 'Wage payment recorded' END;
 ELSIF TG_TABLE_NAME = 'work_receipts' THEN pid := NEW.project_id; msg := 'Shared work receipt confirmed';
 ELSIF TG_TABLE_NAME = 'work_reports' THEN pid := NEW.project_id; msg := NEW.source || ' work report recorded';
 ELSE pid := COALESCE(NEW.project_id,OLD.project_id); msg := CASE WHEN TG_OP = 'INSERT' THEN 'Worker assigned' ELSE 'Worker unassigned' END;
 END IF;
 INSERT INTO public.project_activity(supervisor_id,project_id,description) SELECT supervisor_id,pid,msg FROM public.projects WHERE id = pid;
 RETURN COALESCE(NEW,OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.record_workspace_activity() FROM public,anon,authenticated;
CREATE TRIGGER project_workspace_activity AFTER INSERT OR UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.record_workspace_activity();
CREATE TRIGGER financial_workspace_activity AFTER INSERT ON public.financial_records FOR EACH ROW EXECUTE FUNCTION public.record_workspace_activity();
CREATE TRIGGER report_workspace_activity AFTER INSERT ON public.work_reports FOR EACH ROW EXECUTE FUNCTION public.record_workspace_activity();
CREATE TRIGGER receipt_workspace_activity AFTER INSERT ON public.work_receipts FOR EACH ROW EXECUTE FUNCTION public.record_workspace_activity();
CREATE TRIGGER assignment_workspace_activity AFTER INSERT OR DELETE ON public.project_workers FOR EACH ROW EXECUTE FUNCTION public.record_workspace_activity();

CREATE VIEW public.project_summaries WITH(security_invoker=true) AS
SELECT p.*, coalesce(w.worker_count,0) AS worker_count, coalesce(r.confirmed_attendance,0) AS confirmed_attendance, r.earned_wages AS actual_wage_expense, coalesce(q.pending_confirmations,0) AS pending_confirmations, coalesce(q.pending_reconciliation,0) AS pending_reconciliation, f.revenue, f.other_expense, f.wage_paid,
CASE WHEN r.earned_wages IS NOT NULL THEN r.earned_wages - coalesce(f.wage_paid,0) END AS pending_wages,
CASE WHEN p.expected_revenue IS NOT NULL AND p.projected_wage_cost IS NOT NULL AND p.projected_other_cost IS NOT NULL THEN p.expected_revenue - p.projected_wage_cost - p.projected_other_cost END AS projected_result,
CASE WHEN f.revenue IS NOT NULL AND (r.earned_wages IS NOT NULL OR f.other_expense IS NOT NULL) THEN f.revenue - coalesce(r.earned_wages,0) - coalesce(f.other_expense,0) END AS actual_result
FROM public.projects p
LEFT JOIN LATERAL(SELECT count(*) AS worker_count FROM public.project_workers WHERE project_id=p.id) w ON true
LEFT JOIN LATERAL(SELECT count(*) FILTER(WHERE attendance <> 'absent') AS confirmed_attendance,sum(earned_wages) AS earned_wages FROM public.work_receipts WHERE project_id=p.id) r ON true
LEFT JOIN LATERAL(SELECT sum(amount) FILTER(WHERE kind='revenue') AS revenue,sum(amount) FILTER(WHERE kind='expense') AS other_expense,sum(amount) FILTER(WHERE kind='wage_payment') AS wage_paid FROM public.financial_records WHERE project_id=p.id) f ON true
LEFT JOIN LATERAL(SELECT count(*) FILTER(WHERE sources=1) AS pending_confirmations,count(*) FILTER(WHERE sources=2) AS pending_reconciliation FROM(SELECT wr.worker_id,wr.work_date,count(*) AS sources FROM public.work_reports wr WHERE wr.project_id=p.id AND NOT EXISTS(SELECT 1 FROM public.work_receipts rc WHERE rc.project_id=wr.project_id AND rc.worker_id=wr.worker_id AND rc.work_date=wr.work_date) GROUP BY wr.worker_id,wr.work_date) u) q ON true;
GRANT SELECT ON public.project_summaries TO authenticated,service_role;

CREATE VIEW public.worker_summaries WITH(security_invoker=true) AS
SELECT w.id,w.supervisor_id,w.full_name,w.email,w.trade,w.preferred_language,w.daily_rate,w.created_at,(w.user_id IS NOT NULL) AS access_confirmed,
coalesce(a.project_ids,'{}'::uuid[]) AS project_ids,coalesce(a.project_names,'{}'::text[]) AS project_names,
r.earned_wages,CASE WHEN r.earned_wages IS NOT NULL THEN r.earned_wages-coalesce(f.paid,0) END AS pending_wages,
(SELECT attendance FROM public.work_receipts WHERE worker_id=w.id ORDER BY work_date DESC LIMIT 1) AS latest_attendance,
(SELECT max(work_date) FROM public.work_receipts WHERE worker_id=w.id) AS attendance_date
FROM public.workers w
LEFT JOIN LATERAL(SELECT array_agg(p.id) AS project_ids,array_agg(p.name ORDER BY p.name) AS project_names FROM public.project_workers pw JOIN public.projects p ON p.id=pw.project_id WHERE pw.worker_id=w.id) a ON true
LEFT JOIN LATERAL(SELECT sum(earned_wages) AS earned_wages FROM public.work_receipts WHERE worker_id=w.id) r ON true
LEFT JOIN LATERAL(SELECT sum(amount) AS paid FROM public.financial_records WHERE worker_id=w.id AND kind='wage_payment') f ON true;
GRANT SELECT ON public.worker_summaries TO authenticated,service_role;

CREATE FUNCTION public.supervisor_totals() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
SELECT jsonb_build_object('active_projects',count(*) FILTER(WHERE status='active'),'workers',(SELECT count(*) FROM public.workers WHERE supervisor_id=auth.uid()),'pending_wages',sum(pending_wages),'actual_wage_expense',sum(actual_wage_expense),'other_expense',sum(other_expense),'revenue',sum(revenue),'pending_confirmations',coalesce(sum(pending_confirmations),0),'pending_reconciliation',coalesce(sum(pending_reconciliation),0),'projected_result',sum(projected_result),'actual_result',sum(actual_result),'projected_count',count(projected_result),'actual_count',count(actual_result),'project_count',count(*)) FROM public.project_summaries WHERE supervisor_id=auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.supervisor_totals() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.supervisor_totals() TO authenticated,service_role;