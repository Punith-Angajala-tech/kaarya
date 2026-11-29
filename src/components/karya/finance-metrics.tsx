import type { FinanceSummary } from "@/lib/karya";
import { formatINR } from "@/lib/karya";

export function FinanceMetricGrid({totals:t}:{totals:FinanceSummary}) {
 const rows=[
  {label:"Total project budget",value:t.budget,missing:"Not provided",note:`${t.budget_count} of ${t.project_count} projects`},
  {label:"Projected wage commitment",value:t.projected_wages,missing:"Not provided",note:`${t.forecast_count} of ${t.project_count} projects with forecasts`},
  {label:"Actual wage payments",value:t.paid,note:"Recorded cash payments"},
  {label:"Confirmed earned wages",value:t.earned,note:"Shared confirmed work receipts"},
  {label:"Pending wages",value:t.pending,note:"Confirmed earnings less allocated payments"},
  {label:"Recorded revenue",value:t.revenue},
  {label:"Other recorded expenses",value:t.other_expense},
  {label:"Total recorded expenses",value:t.expenses,note:"Wage payments + other expenses"},
  {label:"Projected profit / loss",value:t.projected_result,missing:"Insufficient data",note:`${t.projected_count} of ${t.project_count} projects with complete inputs`},
  {label:"Actual profit / loss",value:t.actual_result,missing:"Insufficient data",note:`${t.actual_count} of ${t.project_count} projects with revenue and cash expenses`},
 ];
 return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{rows.map(r=><div key={r.label} className="glass min-w-0 rounded-2xl p-3 sm:p-4"><p className="text-xs font-medium text-muted-foreground">{r.label}</p><p className={`mt-2 break-words font-display text-base font-extrabold sm:text-xl ${r.value!==null && r.value<0?"text-destructive":""}`}>{r.value===null?<span className="text-sm font-medium text-muted-foreground">{r.missing ?? "Awaiting records"}</span>:formatINR(r.value)}</p>{r.note && <p className="mt-2 text-xs text-muted-foreground">{r.note}</p>}</div>)}</div>;
}