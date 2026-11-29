"""Live regression: isolated audit fixture, two external saved sessions, no email sends.
Run: python3 src/test/audit/worker_removal.py
Requires /tmp/browser/audit/{fixture,supervisor,worker}.json from the signed-in audit.
Never commit those files. Restores only the test assignment, preserving all record history.
"""
import asyncio
import json
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.async_api import async_playwright, expect

ROOT = Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/browser/audit')
SNAPSHOT = """async f => {
 const {supabase:s}=await import('/src/integrations/supabase/client.ts');
 const result={};
 for(const table of ['work_reports','work_receipts','financial_records','reconciliations','app_notifications']) {
  let q=s.from(table).select('id').eq('project_id',f.projectId);
  if(table==='financial_records') q=q.eq('kind','wage_payment').eq('worker_id',f.workerId);
  const r=await q;if(r.error)throw Error(table+': '+r.error.code);
  result[table]=r.data.map(x=>x.id).sort();
 }
 for(const [name,args] of [
  ['reconciliation_list',{_project_id:f.projectId,_page:0}],
  ['reconciliation_detail',{_id:f.reconciliationId,_event_page:0}],
  ['worker_history',{_kind:'all',_page:0}],
  ['worker_workspace',{_page:0}],
  ['reconciliation_inbox',{_page:0}],
 ]) {const r=await s.rpc(name,args);result[name]={error:r.error?.code??null,data:r.data};}
 return result;
}"""

async def main():
 f=json.loads((ROOT/'fixture.json').read_text())
 name=f.get('projectName','QA Nov29 construction')
 results={}
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  sc=await browser.new_context(storage_state=str(ROOT/'supervisor.json'),permissions=['clipboard-read','clipboard-write'])
  wc=await browser.new_context(storage_state=str(ROOT/'worker.json'))
  sp=await sc.new_page();wp=await wc.new_page()
  await sp.goto(f"http://localhost:8080/projects/{f['projectId']}?tab=workers",wait_until='domcontentloaded')
  await wp.goto('http://localhost:8080/worker',wait_until='domcontentloaded')
  await wp.get_by_role('heading',name=name,exact=True).wait_for()
  await sp.get_by_role('tab',name='workers',exact=True).click()
  box=sp.locator(f"#roster-{f['workerId']}")
  await expect(box).to_be_checked()
  before=await wp.evaluate(SNAPSHOT,f)
  owner_before=await sp.evaluate("""async f=>{const {supabase:s}=await import('/src/integrations/supabase/client.ts');
   const a=await s.from('project_workers').select('*').eq('project_id',f.projectId).eq('worker_id',f.workerId).single();
   if(a.error)throw Error('Test assignment unavailable');
   const r=await s.rpc('reconciliation_detail',{_id:f.reconciliationId,_event_page:0});if(r.error)throw Error('Owner detail unavailable');
   return {assignment:a.data,record:r.data};}""",f)
  for table in ['work_reports','work_receipts','financial_records','reconciliations']:
   assert len(before[table])>0, f'{table}: active fixture must have real saved records'
  assert before['reconciliation_detail']['error'] is None
  removed=False
  try:
   removed=True
   async with sp.expect_response(lambda r:'/rest/v1/project_workers?' in r.url and r.request.method=='DELETE') as response:
    await box.click()
   assert (await response.value).ok
   await expect(box).to_have_count(0)
   after=await wp.evaluate(SNAPSHOT,f)
   for table in ['work_reports','work_receipts','financial_records','reconciliations','app_notifications']:
    assert after[table]==[], f'{table}: removed worker still reads records'
    results[table]='denied after supervisor removal'
   assert after['reconciliation_list']['data']['rows']==[]
   assert after['reconciliation_detail']['error']=='42501'
   assert all(r['project_id']!=f['projectId'] for r in after['worker_history']['data']['rows'])
   assert all(r['project_id']!=f['projectId'] for r in after['worker_workspace']['data']['projects'])
   assert all(r['project_id']!=f['projectId'] for r in after['reconciliation_inbox']['data']['rows'])
   results['detail_list_history_inbox']='removed project inaccessible through every returned record path'
   # Exact confirmed money must disappear from totals, not just project cards.
   receipt=owner_before['record']['receipt']
   for key,amount in [('earned',receipt['earned_wages']),('confirmed_hours',receipt['hours']),('paid',owner_before['record']['paid'])]:
    assert (after['worker_workspace']['data'][key] or 0)==(before['worker_workspace']['data'][key] or 0)-amount
   results['workspace_totals']='removed project earnings, payments and hours excluded'
   action_codes=await wp.evaluate("""async f=>{const {supabase:s}=await import('/src/integrations/supabase/client.ts');const codes={};
    for(const action of ['clarify','correct','propose','confirm','dispute','cancel']){
     const r=await s.rpc('reconciliation_action',{_id:f.reconciliationId,_request_id:crypto.randomUUID(),_expected_revision:0,_action:action,_payload:{message:'Removal regression'}});codes[action]=r.error?.code??'allowed';
    }return codes;}""",f)
   assert all(code=='42501' for code in action_codes.values()),action_codes
   results['all_six_actions']='denied, including confirmation and receipt creation'
   owner_after=await sp.evaluate("""async f=>{const {supabase:s}=await import('/src/integrations/supabase/client.ts');const r=await s.rpc('reconciliation_detail',{_id:f.reconciliationId,_event_page:0});if(r.error)throw Error('Owner access lost');return r.data;}""",f)
   assert owner_after==owner_before['record'],'History or receipt changed during revocation'
   results['owner_history']='original reports, events, receipt and payment totals unchanged'
   await wp.reload(wait_until='domcontentloaded')
   await wp.get_by_text('No assigned projects.',exact=True).wait_for()
   await expect(wp.get_by_role('heading',name=name,exact=True)).to_have_count(0)
   await wp.screenshot(path=str(ROOT/'removed_worker.png'))
   await wp.goto(f"http://localhost:8080/worker/reconciliation/{f['reconciliationId']}",wait_until='domcontentloaded')
   await wp.get_by_text('This work record is not yours or project access was removed',exact=False).wait_for()
   await wp.screenshot(path=str(ROOT/'removed_worker_review.png'))
   results['worker_ui']='saved project disappears; direct review shows access denial'
  finally:
   if removed:
    await sp.evaluate("""async assignment=>{const {supabase:s}=await import('/src/integrations/supabase/client.ts');const r=await s.from('project_workers').insert(assignment);if(r.error)throw Error('Test assignment restoration failed: '+r.error.code);} """,owner_before['assignment'])
  restored=await wp.evaluate(SNAPSHOT,f)
  for table in ['work_reports','work_receipts','financial_records','reconciliations']:
   assert restored[table]==before[table]
  assert restored['reconciliation_detail']['error'] is None
  results['active_access_restored']='same immutable records visible to assigned worker again'
  # Generate and copy an invitation through the actual supervisor screen; abort other alert sends.
  dispatch_url=await sp.evaluate("async()=>{return (await import('/src/lib/notifications.functions.ts')).dispatchNotificationSource.url;}")
  await sp.route('**'+dispatch_url,lambda route:route.abort())
  await sp.goto(f"http://localhost:8080/projects/{f['projectId']}",wait_until='domcontentloaded')
  await sp.get_by_role('tab',name='overview',exact=True).click()
  await sp.get_by_role('button',name='Generate replacement invitation',exact=True).click()
  await sp.get_by_role('button',name='Copy link',exact=True).click()
  copied=await sp.evaluate('navigator.clipboard.readText()')
  assert '/join?invite=' in copied
  results['copy_invitation']='replacement invitation generated and clipboard link verified'
  token=parse_qs(urlparse(f['inviteUrl']).query)['invite'][0]
  disabled=await sp.evaluate("""async args=>{const fn=await import('/src/lib/invitation-email.functions.ts');return fn.emailProjectInvitations({data:args});}""",{'invitationId':f['projectId'],'token':token,'page':0})
  assert disabled['status']=='disabled' and disabled['results']==[] and not disabled['hasMore']
  results['old_invitation_endpoint']='authenticated old caller cannot send invitations'
  (ROOT/'worker-removal-results.json').write_text(json.dumps(results,indent=2))
  print(json.dumps(results,indent=2))
  await browser.close()

asyncio.run(main())