import { supabase } from "@/integrations/supabase/client";

/** Live contract tests for the same PostgreSQL numeric service used by every financial display.
 * Run in an authenticated browser: await import('/src/test/finance-contract.ts').then(m=>m.runFinanceContractTests()).
 * These fixtures do not write any records or fabricate shared receipts.
 */
export async function runFinanceContractTests() {
 // PostgreSQL accepts null numeric arguments; generated RPC argument types omit that possibility.
 const calculate=supabase.rpc.bind(supabase) as unknown as (name:"finance_calculate",args:Record<string,number|null>)=>PromiseLike<{data:Record<string,unknown>|null;error:{message:string}|null}>;
 const base={budget:1000,projected_wages:300,projected_other:50,expected_revenue:1200,earned:700,paid:200,other_expense:100,revenue:1000};
 const cases=[
  {name:"Missing revenue stays unknown, not budget",input:{revenue:null},key:"actual_result",expected:null},
  {name:"Missing cash expenses stay unknown despite earned wages",input:{paid:null,other_expense:null},key:"actual_result",expected:null},
  {name:"Partially paid wages leave an obligation",input:{},key:"pending",expected:500},
  {name:"Fully paid wages leave zero pending",input:{paid:700},key:"pending",expected:0},
  {name:"Confirmed overtime is an obligation, not a cash expense",input:{earned:850},key:"pending",expected:650},
  {name:"Unpaid confirmed overtime does not reduce cash profit",input:{earned:850},key:"actual_result",expected:700},
  {name:"Unknown earned wages do not invent obligations",input:{earned:null},key:"pending",expected:null},
  {name:"Missing projected costs prevent profit forecast",input:{projected_other:null},key:"projected_result",expected:null},
  {name:"Explicit zero cost is a valid forecast",input:{projected_other:0},key:"projected_result",expected:900},
  {name:"Currency arithmetic preserves exact paise",input:{paid:0.1,other_expense:0.2,revenue:1},key:"actual_result",expected:0.7},
  {name:"Cash budget utilisation ignores unpaid wages",input:{},key:"utilisation",expected:30},
  {name:"Zero budget has no invented utilisation",input:{budget:0},key:"utilisation",expected:null},
  {name:"Multiple workers' confirmed receipts are summed once",input:{earned:750+850,paid:400+300},key:"pending",expected:900},
  {name:"Corrected jointly confirmed amount replaces the original proposal",input:{earned:725,paid:200},key:"pending",expected:525},
  {name:"Negative actual profit is preserved",input:{revenue:50},key:"actual_result",expected:-250},
 ];
 for(const c of cases) {
  const {data,error}=await calculate("finance_calculate",{...base,...c.input});
  if(error) throw new Error(`${c.name}: ${error.message}`);
  const actual=data && typeof data==="object" && !Array.isArray(data)?data[c.key]:undefined;
  if(actual!==c.expected) throw new Error(`${c.name}: expected ${c.expected}, received ${actual}`);
 }
 const {data:first,error:firstError}=await supabase.rpc("finance_calculate",base);
 const {data:second,error:secondError}=await supabase.rpc("finance_calculate",{...base,paid:100,revenue:600});
 if(firstError || secondError) throw new Error("Multiple project calculation failed");
 const firstValue=first && typeof first==="object" && !Array.isArray(first)?first["actual_result"]:null;
 const secondValue=second && typeof second==="object" && !Array.isArray(second)?second["actual_result"]:null;
 if(firstValue!==700 || secondValue!==400) throw new Error("Projects must calculate independently without leaking budgets into revenue");
 return {passed:cases.length+1};
}