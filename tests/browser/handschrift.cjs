// Handschrift im echten Browser: Bruch schreiben, Zeichen per Antippen ändern. Braucht Playwright: node tests/browser/handschrift.cjs
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
;(async()=>{
 const browser=await chromium.launch(),errors=[]
 for(const viewport of [{width:1024,height:768},{width:390,height:780}]){
  const page=await(await browser.newContext({viewport})).newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url)
  await page.evaluate(()=>{state.blocks=[];state.ink=[];view='board';render();startInk7()})
  const line=async(...pts)=>{await page.mouse.move(...pts[0]);await page.mouse.down();for(const p of pts.slice(1))await page.mouse.move(...p,{steps:12});await page.mouse.up()}
  // Bruch: 1 über Bruchstrich über 7
  await line([180,250],[180,290]);await line([150,305],[215,306]);await line([165,320],[195,320],[175,362])
  await page.waitForFunction(()=>document.querySelector('#ink7text')?.value==='(1)/(7)')
  if(await page.locator('#ink7symbols').isHidden())await page.click('#ink7fix')
  await page.click('button[aria-label="Zeichen 2"]');await page.click('button[aria-label="Zeichen 2 als 7"]')
  assert.equal(await page.inputValue('#ink7text'),'(7)/(7)')
  await page.click('button[aria-label="Zeichen 2"]');await page.click('button[aria-label="Alle Zeichen zeigen"]');await page.click('button[aria-label="Zeichen 2 als 3"]')
  assert.equal(await page.inputValue('#ink7text'),'(3)/(7)')
  assert(await page.evaluate(()=>{const r=document.querySelector('#ink7bar').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),'Leiste läuft hinaus')
  await page.click('#ink7apply')
  assert.equal(await page.evaluate(()=>estr(last(state.blocks[0]).e).replace(/[()]/g,'')),'3/7')
  // Zeileneingabe im Dialog
  await page.evaluate(()=>entry('Term','Test','',()=>{}));await page.click('#lineDetails summary')
  const c=await page.locator('#lineInk').boundingBox()
  await line([c.x+40,c.y+40],[c.x+40,c.y+90])
  await page.click('#lineOut button[aria-label="Zeichen 1"]');await page.click('button[aria-label="Zeichen 1 als 7"]')
  assert.equal(await page.inputValue('#lineText'),'7')
  await page.context().close()
 }
 assert.deepEqual(errors,[]);await browser.close();console.log('handschrift (Browser): alle Prüfungen bestanden')
})().catch(e=>{console.error(e);process.exit(1)})
