import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(storage_state='/tmp/browser/audit/supervisor.json',viewport={'width':1280,'height':1800});page=await c.new_page();await page.goto('http://localhost:8080/analytics',wait_until='domcontentloaded');await page.get_by_role('heading',name='Financial analytics',exact=True).wait_for();await page.wait_for_timeout(800);await page.set_viewport_size({'width':320,'height':844})
  for delay in [120,380]:
   await page.wait_for_timeout(delay);print('after resize',delay,await page.evaluate('''()=>({w:document.documentElement.scrollWidth,nodes:[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>321).slice(-12).map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'svg',text:e.innerText?.slice(0,80),w:e.getBoundingClientRect().width}))})'''))
  await b.close()
asyncio.run(main())
