import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINR, type FinanceProject, type financeResponseSchema } from "@/lib/karya";
import type { z } from "zod";
import { Blank, Section } from "./workspace";

type Trend = z.infer<typeof financeResponseSchema>["trends"][number];
const tones=["var(--chart-1)","var(--chart-2)","var(--chart-3)"];
const amount=(v:unknown)=>typeof v==="number"?formatINR(v):"Awaiting records";
const axisAmount=(v:number)=>new Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(v);
const tooltipStyle={backgroundColor:"var(--popover)",borderColor:"var(--border)",color:"var(--popover-foreground)",borderRadius:8};
type Series={key:string;label:string};
function MoneyBars({rows,series}:{rows:FinanceProject[];series:Series[]}) {
 if(!rows.some(r=>series.some(s=>typeof Reflect.get(r,s.key)==="number"))) return <Blank>Awaiting records</Blank>;
 return <div className="h-80 min-w-0 overflow-hidden text-xs" role="img" aria-label={series.map(s=>s.label).join(" versus ")}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{left:0,right:8,bottom:16,top:8}}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="name" tickFormatter={(v:string)=>v.length>14?`${v.slice(0,12)}…`:v} stroke="var(--muted-foreground)" interval="preserveStartEnd"/><YAxis width={55} tickFormatter={axisAmount} stroke="var(--muted-foreground)"/><Tooltip formatter={amount} contentStyle={tooltipStyle} cursor={{fill:"var(--muted)"}}/><Legend/>{series.map((s,i)=><Bar key={s.key} dataKey={s.key} name={s.label} fill={tones[i]} maxBarSize={32} isAnimationActive={false}/>)}</BarChart></ResponsiveContainer></div>;
}
function MoneyTrend({rows,series}:{rows:Trend[];series:Series[]}) {
 if(!rows.some(r=>series.some(s=>typeof Reflect.get(r,s.key)==="number"))) return <Blank>Awaiting records</Blank>;
 return <div className="h-72 min-w-0 overflow-hidden text-xs" role="img" aria-label={series.map(s=>s.label).join(" and ")+" by month"}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{left:0,right:12,top:10}}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="month" tickFormatter={(v:string)=>v.slice(2)} stroke="var(--muted-foreground)" minTickGap={15}/><YAxis width={55} tickFormatter={axisAmount} stroke="var(--muted-foreground)"/><Tooltip formatter={amount} contentStyle={tooltipStyle}/><Legend/>{series.map((s,i)=><Line key={s.key} dataKey={s.key} name={s.label} stroke={tones[i]} strokeWidth={2} dot={{r:3}} connectNulls={false} isAnimationActive={false}/>)}</LineChart></ResponsiveContainer></div>;
}
export function FinanceCharts({projects,trends}:{projects:FinanceProject[];trends:Trend[]}) {
 return <div className="space-y-7"><div className="grid min-w-0 gap-7 xl:grid-cols-2"><Section title="Budget versus recorded expenses"><MoneyBars rows={projects} series={[{key:"budget",label:"Budget"},{key:"expenses",label:"Cash expenses"}]}/></Section><Section title="Projected versus paid wages"><MoneyBars rows={projects} series={[{key:"projected_wages",label:"Wage forecast"},{key:"paid",label:"Paid wages"},{key:"earned",label:"Confirmed earned"}]}/></Section><Section title="Wage cost trends · last 12 months"><MoneyTrend rows={trends} series={[{key:"earned",label:"Confirmed earned"},{key:"paid",label:"Cash paid"}]}/></Section><Section title="Revenue and expense trends · last 12 months"><MoneyTrend rows={trends} series={[{key:"revenue",label:"Revenue"},{key:"expenses",label:"Cash expenses"}]}/></Section><Section title="Pending wage distribution"><MoneyBars rows={projects} series={[{key:"pending",label:"Outstanding confirmed wages"}]}/></Section><Section title="Recorded project cost breakdown"><MoneyBars rows={projects} series={[{key:"paid",label:"Wage payments"},{key:"other_expense",label:"Other expenses"}]}/></Section></div></div>;
}