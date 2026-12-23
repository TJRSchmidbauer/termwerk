// Barrierefreiheit, Touch und Layout. Braucht Playwright: node tests/browser/fix-layout.cjs [Name ...]
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const checks={}

async function open(browser,width=1280,height=800,touch=false){
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch})
 context.setDefaultTimeout(6000)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url)
 page.done=async()=>{assert.deepEqual(errors,[]);await context.close()}
 return page
}

// 1
checks.lernspuren=async browser=>{
 for(const answer of ['dismiss','accept']){
  const page=await open(browser);let asked=0
  page.on('dialog',d=>{asked++;return d[answer]()})
  await page.evaluate(()=>{state.records=[{topic:'eq',event:1,time:1}];save();go('teacher')})
  await page.getByRole('button',{name:'Lernspuren löschen'}).click()
  assert.equal(asked,1,'Rückfrage')
  const count=answer==='accept'?0:1
  assert.equal(await page.evaluate(()=>state.records.length),count)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('termwerk-v1')).records.length),count)
  await page.done()
 }
}

// 2
checks.schmal=async browser=>{
 for(const width of [320,339,390]){
  const page=await open(browser,width,640,true)
  const r=await page.evaluate(()=>{const body=document.querySelector('.current .stepbody'),five=[...body.querySelectorAll('[data-side=h] .node')].pop(),q=five.getBoundingClientRect()
   return {need:body.scrollWidth,have:body.clientWidth,hit:five.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))}})
  assert.ok(r.need<=r.have&&r.hit,width+': '+JSON.stringify(r))
  for(const title of ['Zeilenmenü','Befehlsstrich schreiben'])await page.locator('.current [title="'+title+'"]').click({trial:true})
  await page.done()
 }
}

;(async()=>{
 const browser=await chromium.launch(),failed=[]
 try{
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(checks)){
   try{await checks[name](browser)}catch(e){failed.push(name);console.error(name+': '+e.message)}
  }
 }finally{await browser.close()}
 if(failed.length){console.error('fix-layout: FAIL '+failed.join(', '));process.exit(1)}
 console.log('fix-layout (Browser): PASS')
})()
