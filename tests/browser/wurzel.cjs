// Wurzelzeichen und Überstrich bilden eine Form; nirgends steht "sqrt(" als Text. Braucht Playwright.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
;(async()=>{
 const browser=await chromium.launch()
 for(const size of [{width:1280,height:900},{width:390,height:844,touch:true}]){
  const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.evaluate(()=>{const k=mathblock('x*sqrt(3)=sqrt(75)',20,20);k.steps.push({e:safe(parse('x=sqrt(75)/sqrt(3)')),why:'Rechnen',command9:{op:'div',a:parse('sqrt(3)').l}})
   state.blocks=[k,mathblock('sqrt(x+1/2)+sqrt(sqrt(16))=4',20,520)];state.tipDone=true;active=k.id;render()})
  const bad=await page.evaluate(()=>[...document.querySelectorAll('.formula .node,.steplabel .node')].filter(n=>n.querySelector(':scope>.rad')).map(n=>{
   const rad=n.querySelector(':scope>.rad').getBoundingClientRect(),sign=n.querySelector(':scope>.op').getBoundingClientRect()
   const d=[sign.top-rad.top,sign.bottom-rad.bottom,sign.right-rad.left].map(v=>Math.round(Math.abs(v)*10)/10)
   return d.some(v=>v>1.5)?n.textContent+' '+d.join('/'):''}).filter(Boolean))
  assert.deepEqual(bad,[],size.width+' px: Zeichen und Strich passen nicht zusammen')
  assert.ok(await page.evaluate(()=>document.querySelectorAll('.node>.rad').length)>=6)
  assert.ok(!(await page.locator('#root').innerText()).includes('sqrt'),'"sqrt" als Text sichtbar')
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.steplabel .rad')].every(r=>r.getBoundingClientRect().height<40)),'Wurzel in der Bedingung auseinandergezogen')
  assert.deepEqual(errors,[])
  await context.close()
 }
 await browser.close()
 console.log('browser wurzel: PASS')
})().catch(e=>{console.error(e);process.exit(1)})
