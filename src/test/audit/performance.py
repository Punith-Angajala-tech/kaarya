import asyncio,json,math
from pathlib import Path
from playwright.async_api import async_playwright

def stats(values):
 values=sorted(values);return {'samples':len(values),'median_ms':round(values[len(values)//2],1),'p95_ms':round(values[math.ceil(.95*len(values))-1],1),'max_ms':round(max(values),1)}
async def main():
 f=json.loads(Path('/tmp/browser/audit/fixture.json').read_text());result={'environment':'localhost Vite development, headless Chromium; not production build or physical mobile','mobile_profile':{'viewport':'390x844','latency_ms':80,'download_mbps':9,'upload_mbps':1.5,'cpu_slowdown':4}}
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(storage_state='/tmp/browser/audit/supervisor.json');page=await c.new_page();await page.goto('http://localhost:8080/dashboard',wait_until='domcontentloaded');await page.get_by_role('heading',name='Home',exact=True).wait_for()
  values=await page.evaluate("""async(f)=>{const {supabase:s}=await import('/src/integrations/supabase/client.ts');const out=[];const names=['supervisor_totals','supervisor_finance','reconciliation_detail'];for(let i=0;i<25;i++){await Promise.all(names.map(async name=>{const start=performance.now();const r=await s.rpc(name,name==='reconciliation_detail'?{_id:f.reconciliationId,_event_page:0}:name==='supervisor_finance'?{_project_id:f.projectId,_page:0}:undefined);if(r.error)throw Error(r.error.message);out.push({name,ms:performance.now()-start});}));}return out;}""",f)
  result['api_workload']='75 authenticated read operations, 3 concurrent requests per batch, warmed browser, no network or CPU throttling; two-worker project, one receipt and a small history'
  result['api_overall']=stats([r['ms'] for r in values]);result['api_by_operation']={name:stats([r['ms'] for r in values if r['name']==name]) for name in sorted(set(r['name'] for r in values))}
  cold=[]
  for sample in range(3):
   mc=await b.new_context(storage_state='/tmp/browser/audit/supervisor.json',viewport={'width':390,'height':844});mp=await mc.new_page();await mp.add_init_script("if(location.origin==='http://localhost:8080'){window.auditLongTasks=[];new PerformanceObserver(list=>window.auditLongTasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask',buffered:true});}")
   cdp=await mc.new_cdp_session(mp);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':80,'downloadThroughput':9*1000000/8,'uploadThroughput':1.5*1000000/8});await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
   await mp.goto('http://localhost:8080/dashboard',wait_until='domcontentloaded',timeout=60000);await mp.get_by_role('heading',name='Home',exact=True).wait_for(timeout=60000);await mp.get_by_role('button',name='New project',exact=True).wait_for();await mp.get_by_text('QA Nov29 construction',exact=True).first.wait_for(timeout=60000)
   info=await mp.evaluate("""()=>({usable_ms:performance.now(),long_tasks:window.auditLongTasks,resource_count:performance.getEntriesByType('resource').length,transferred_bytes:performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.transferSize,0)})""");cold.append(info);await mc.close()
  result['cold_mobile_samples']=cold;result['cold_mobile_usable']=stats([r['usable_ms'] for r in cold])
  await page.goto('http://localhost:8080/notifications',wait_until='domcontentloaded');await page.get_by_role('heading',name='Notifications',exact=True).wait_for();interaction=[]
  for i in range(10):
   button=page.get_by_role('button',name='Unread' if i%2==0 else 'All',exact=True);await button.click();await button.wait_for();await page.wait_for_function("label=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===label&&b.getAttribute('aria-pressed')==='true')",arg='Unread' if i%2==0 else 'All')
   await page.evaluate("""()=>{window.auditClick=null;document.addEventListener('click',()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>window.auditClick=performance.now()-start));},{once:true,capture:true})}""");button=page.get_by_role('button',name='All' if i%2==0 else 'Unread',exact=True);await button.click();await page.wait_for_function('window.auditClick!==null');interaction.append(await page.evaluate('window.auditClick'))
  result['interaction_click_to_two_frames']=stats(interaction);Path('/tmp/browser/audit/performance-results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2));await b.close()
asyncio.run(main())
