"""Run against isolated test records with two saved browser sessions, never production records.

python3 src/test/notification-live.py --supervisor-session /tmp/browser/supervisor.json \
  --worker-session /tmp/browser/worker.json --fixture /tmp/browser/fixture.json
Fixture keys: projectId, workerId. The project must have a confirmed receipt and notifications.
"""
import argparse
import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright


async def main(args):
    fixture = json.loads(Path(args.fixture).read_text())
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        supervisor = await browser.new_context(storage_state=args.supervisor_session)
        worker = await browser.new_context(storage_state=args.worker_session)
        sp, wp = await supervisor.new_page(), await worker.new_page()
        await sp.goto("http://localhost:8080/notifications", wait_until="domcontentloaded")
        await wp.goto("http://localhost:8080/worker/notifications", wait_until="domcontentloaded")
        await sp.get_by_role("heading", name="Notifications", exact=True).wait_for()
        await wp.get_by_role("heading", name="Notifications", exact=True).wait_for()
        own_id = await sp.evaluate("""async()=>{
          const {supabase:s}=await import('/src/integrations/supabase/client.ts');
          const r=await s.from('app_notifications').select('id').limit(1).single();
          if(r.error)throw Error(r.error.message);return r.data.id;
        }""")
        await wp.evaluate("""async(otherId)=>{
          const {supabase:s}=await import('/src/integrations/supabase/client.ts');
          const {data:{user}}=await s.auth.getUser();if(!user)throw Error('worker session missing');
          const own=await s.from('app_notifications').select('*');
          if(own.error || !own.data.length)throw Error('worker notification missing');
          if(own.data.some(r=>r.recipient_id!==user.id))throw Error('recipient isolation failed');
          const other=await s.from('app_notifications').select('id').eq('id',otherId);
          if(other.error || other.data.length!==0)throw Error('other recipient is readable');
          const changed=await s.from('app_notifications').update({read_at:new Date().toISOString()}).eq('id',otherId).select('id');
          if(changed.error || changed.data.length!==0)throw Error('other read status is writable');
          const fake=await s.from('app_notifications').update({title:'Fabricated receipt'}).eq('id',own.data[0].id);
          if(!fake.error)throw Error('notification content is writable');
        }""", own_id)
        await sp.evaluate("""async(f)=>{
          const {supabase:s}=await import('/src/integrations/supabase/client.ts');
          const r=await s.from('work_receipts').select('id,earned_wages').eq('project_id',f.projectId).single();
          if(r.error)throw Error(r.error.message);
          const payments=await s.from('financial_records').select('amount').eq('receipt_id',r.data.id).eq('kind','wage_payment');
          if(payments.error)throw Error(payments.error.message);
          const remaining=Number(r.data.earned_wages)-payments.data.reduce((sum,p)=>sum+Number(p.amount),0);
          const payment={project_id:f.projectId,worker_id:f.workerId,receipt_id:r.data.id,kind:'wage_payment',amount:remaining+1,recorded_on:'2026-11-29',description:'Rejected test overpayment'};
          const over=await s.from('financial_records').insert(payment);
          if(!over.error?.message.includes('remaining confirmed wages'))throw Error('overpayment protection failed');
          const fake=await s.from('financial_records').insert({...payment,amount:1,receipt_id:'00000000-0000-4000-8000-000000000001'});
          if(!fake.error?.message.includes('confirmed receipt'))throw Error('false receipt protection failed');
        }""", fixture)
        print("PASS: private notifications, immutable content, payment limits and confirmed receipt checks")
        await browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--supervisor-session", required=True)
    parser.add_argument("--worker-session", required=True)
    parser.add_argument("--fixture", required=True)
    asyncio.run(main(parser.parse_args()))