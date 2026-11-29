ALTER TABLE public.projects ADD COLUMN expected_working_days integer CHECK(expected_working_days BETWEEN 1 AND 3660);
CREATE FUNCTION public.finance_calculate(budget numeric, projected_wages numeric, projected_other numeric, expected_revenue numeric, earned numeric, paid numeric, other_expense numeric, revenue numeric) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=public AS $$
SELECT jsonb_build_object('budget',budget,'projected_wages',projected_wages,'earned',earned,'paid',paid,'other_expense',other_expense,'revenue',revenue,
'expenses',CASE WHEN paid IS NOT NULL OR other_expense IS NOT NULL THEN coalesce(paid,0)+coalesce(other_expense,0) END,
'pending',CASE WHEN earned IS NOT NULL THEN earned-coalesce(paid,0) END,
'projected_result',CASE WHEN expected_revenue IS NOT NULL AND projected_wages IS NOT NULL AND projected_other IS NOT NULL THEN expected_revenue-projected_wages-projected_other END,
'actual_result',CASE WHEN revenue IS NOT NULL AND (paid IS NOT NULL OR other_expense IS NOT NULL) THEN revenue-coalesce(paid,0)-coalesce(other_expense,0) END,
'utilisation',CASE WHEN budget>0 AND (paid IS NOT NULL OR other_expense IS NOT NULL) THEN round((coalesce(paid,0)+coalesce(other_expense,0))*100/budget,2) END)
$$;
REVOKE EXECUTE ON FUNCTION public.finance_calculate(numeric,numeric,numeric,numeric,numeric,numeric,numeric,numeric) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.finance_calculate(numeric,numeric,numeric,numeric,numeric,numeric,numeric,numeric) TO authenticated,service_role;
CREATE VIEW public.finance_project_metrics WITH(security_invoker=true) AS
SELECT p.id,p.supervisor_id,p.name,p.status,p.expected_working_days,p.projected_other_cost,p.expected_revenue,
coalesce(a.worker_count,0) AS worker_count,coalesce(r.receipt_count,0) AS receipt_count,
coalesce(s.pending_confirmations,0) AS pending_confirmations,coalesce(s.pending_reconciliation,0) AS pending_reconciliation,
CASE WHEN p.expected_working_days IS NOT NULL AND a.worker_count>0 AND a.rate_count=a.worker_count THEN 'assignment_rates' ELSE 'entered_forecast' END AS forecast_source,c.*
FROM public.projects p
LEFT JOIN LATERAL (SELECT count(*) worker_count,count(daily_wage) rate_count,sum(daily_wage) rates FROM public.project_workers WHERE project_id=p.id) a ON true
LEFT JOIN LATERAL (SELECT sum(earned_wages) earned,count(*) receipt_count FROM public.work_receipts WHERE project_id=p.id) r ON true
LEFT JOIN LATERAL (SELECT sum(amount) FILTER(WHERE kind='wage_payment') paid,sum(amount) FILTER(WHERE kind='expense') other_expense,sum(amount) FILTER(WHERE kind='revenue') revenue FROM public.financial_records WHERE project_id=p.id) f ON true
LEFT JOIN public.project_summaries s ON s.id=p.id
CROSS JOIN LATERAL jsonb_to_record(public.finance_calculate(p.budget,CASE WHEN p.expected_working_days IS NOT NULL AND a.worker_count>0 AND a.rate_count=a.worker_count THEN a.rates*p.expected_working_days ELSE p.projected_wage_cost END,p.projected_other_cost,p.expected_revenue,r.earned,f.paid,f.other_expense,f.revenue)) AS c(budget numeric,projected_wages numeric,earned numeric,paid numeric,other_expense numeric,revenue numeric,expenses numeric,pending numeric,projected_result numeric,actual_result numeric,utilisation numeric);
GRANT SELECT ON public.finance_project_metrics TO authenticated,service_role;
CREATE FUNCTION public.supervisor_finance(_project_id uuid DEFAULT NULL,_page integer DEFAULT 0) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH scoped AS MATERIALIZED (SELECT * FROM public.finance_project_metrics WHERE supervisor_id=(select auth.uid()) AND (_project_id IS NULL OR id=_project_id)),
page_rows AS (SELECT * FROM scoped ORDER BY name,id LIMIT 20 OFFSET greatest(_page,0)*20),
months AS (SELECT generate_series(date_trunc('month',current_date)-interval '11 months',date_trunc('month',current_date),interval '1 month')::date AS month_key),
cash AS (SELECT date_trunc('month',f.recorded_on)::date AS month_key,sum(f.amount) FILTER(WHERE f.kind='revenue') revenue,sum(f.amount) FILTER(WHERE f.kind='wage_payment') paid,sum(f.amount) FILTER(WHERE f.kind IN ('expense','wage_payment')) expenses FROM public.financial_records f JOIN scoped s ON s.id=f.project_id WHERE f.recorded_on>=date_trunc('month',current_date)-interval '11 months' AND f.recorded_on<date_trunc('month',current_date)+interval '1 month' GROUP BY 1),
earnings AS (SELECT date_trunc('month',r.work_date)::date AS month_key,sum(r.earned_wages) earned FROM public.work_receipts r JOIN scoped s ON s.id=r.project_id WHERE r.work_date>=date_trunc('month',current_date)-interval '11 months' AND r.work_date<date_trunc('month',current_date)+interval '1 month' GROUP BY 1),
trends AS (SELECT to_char(m.month_key,'YYYY-MM') AS month,c.revenue,c.paid,c.expenses,e.earned FROM months m LEFT JOIN cash c USING(month_key) LEFT JOIN earnings e USING(month_key) ORDER BY m.month_key)
SELECT jsonb_build_object('totals',(SELECT jsonb_build_object('budget',sum(budget),'projected_wages',sum(projected_wages),'earned',sum(earned),'paid',sum(paid),'other_expense',sum(other_expense),'revenue',sum(revenue),'expenses',sum(expenses),'pending',sum(pending),'projected_result',sum(projected_result),'actual_result',sum(actual_result),'project_count',count(*),'budget_count',count(budget),'forecast_count',count(projected_wages),'projected_count',count(projected_result),'actual_count',count(actual_result)) FROM scoped),'projects',coalesce((SELECT jsonb_agg(to_jsonb(p)-'supervisor_id') FROM page_rows p),'[]'::jsonb),'trends',coalesce((SELECT jsonb_agg(to_jsonb(t)) FROM trends t),'[]'::jsonb))
$$;
REVOKE EXECUTE ON FUNCTION public.supervisor_finance(uuid,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.supervisor_finance(uuid,integer) TO authenticated,service_role;
COMMENT ON VIEW public.finance_project_metrics IS 'Authoritative numeric finance: cash payments and confirmed obligations are distinct. Assignment forecasts require entered working days and complete snapshot rates.';
COMMENT ON COLUMN public.project_summaries.actual_result IS 'DEPRECATED for financial display: use finance_project_metrics.actual_result for recorded cash expenses.';
COMMENT ON COLUMN public.project_summaries.actual_wage_expense IS 'DEPRECATED misleading alias of earned wages: use finance_project_metrics.earned or paid explicitly.';
CREATE INDEX IF NOT EXISTS financial_records_project_date_idx ON public.financial_records(project_id,recorded_on);
CREATE INDEX IF NOT EXISTS work_receipts_project_date_idx ON public.work_receipts(project_id,work_date);