import asyncio,json,sys
from pathlib import Path
from playwright.async_api import async_playwright
WIDTHS=[320,360,375,390,414,430,768,1280]
async def main():
 role=sys.argv[1];f=json.loads(Path('/tmp/browser/audit/fixture.json').read_text());paths=([('/dashboard','Home'),('/projects','Ongoing projects'),('/workers','Workers'),('/history','History'),('/analytics','Financial analytics'),('/notifications','Notifications'),('/settings','Settings'),('/projects/'+f['projectId'],'QA Nov29 construction'),('/reconciliation/'+f['reconciliationId'],'Shared work review')] if role=='supervisor' else [('/worker','My projects'),('/worker/attendance','Attendance'),('/worker/earnings','Earnings'),('/worker/profile','Profile'),('/worker/notifications','Notifications'),('/worker/reconciliation/'+f['reconciliationId'],'Shared work review')]);results=[]
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(storage_state='/tmp/browser/audit/'+role+'.json');page=await c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for path,title in paths:
   await page.goto('http://localhost:8080'+path,wait_until='domcontentloaded');await page.get_by_role('heading',name=title,exact=True).first.wait_for()
   await page.evaluate('document.fonts.ready');await page.wait_for_timeout(200)
   for width in WIDTHS:
    await page.set_viewport_size({'width':width,'height':1800 if width>=768 else 844});await page.wait_for_timeout(120)
    data=await page.evaluate('''()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('button,label,h1,h2,p,dd')].filter(e=>e.getBoundingClientRect().width>0&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX==='visible').map(e=>({tag:e.tagName,text:e.innerText.slice(0,80),extra:e.scrollWidth-e.clientWidth})).slice(0,10)})''');data.update({'path':path,'widthTested':width});results.append(data)
    if width==320:await page.screenshot(path='/tmp/browser/audit/'+role+'_'+path.replace('/','_')+'_320.png')
  Path('/tmp/browser/audit/'+role+'-responsive.json').write_text(json.dumps({'cases':results,'runtimeErrors':errors},indent=2));print(role,'screen/width cases',len(results),'horizontal overflows',sum(r['width']>r['viewport'] for r in results),'text clipping reports',sum(bool(r['clipped']) for r in results),'runtime errors',errors)
  for r in results:
   if r['width']>r['viewport'] or r['clipped']:print(r)
  await b.close()
asyncio.run(main())
