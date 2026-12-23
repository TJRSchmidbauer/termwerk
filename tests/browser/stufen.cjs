// Stufen ★ bis ★★★ im echten Browser. Braucht Playwright: node tests/browser/stufen.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true},{name:'320',width:320,height:568}]

async function walk(browser,size){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch})
 context.setDefaultTimeout(8000)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>{errors.push('Dialog: '+d.message());d.dismiss()})
 await page.goto(url)
 const tap=l=>size.touch?l.tap():l.click()
 const fits=async what=>assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.viewpage,.bank-task')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.scrollWidth+'>'+e.clientWidth)
  .concat([...document.querySelectorAll('.bank-next button')].filter(e=>e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent))),[],size.name+' '+what)
 const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'stufen-'+name+'-'+size.name+'.png')})}
 const card=id=>page.locator('.bank-task[data-bank="'+id+'"]')
 const answer=async(id,text)=>{await card(id).locator('input').fill(text);await tap(card(id).getByRole('button',{name:'Prüfen'}))}
 const right=id=>page.evaluate(id=>{const [type,goal]=bankItems[id].check;return Array.isArray(goal)?goal.join(';'):String(goal)},id)
 const step=id=>card(id).locator('.bank-next button')
 const item=(topic,afb)=>page.evaluate(([t,a])=>bankItems.find(q=>q.topic===t&&q.afb===a).id,[topic,afb])
 const level=id=>page.evaluate(id=>[bankItems[id].topic,bankItems[id].afb],id)
 const openedFrom=async id=>Number(await card(id).locator('xpath=following-sibling::article[1]').getAttribute('data-bank'))

 await page.evaluate(()=>go('tasks'));await fits('Sammlung')
 await page.locator('#bank-level').selectOption('3')
 assert.equal(await page.locator('.bank-stars').first().getAttribute('aria-label'),'Stufe 3 von 3')
 assert.equal(await page.locator('.bank-stars').first().textContent(),'★★★')
 await page.locator('#bank-level').selectOption('1');await page.locator('#bank-topic').selectOption('eq')

 // richtig auf ★: Schwerer öffnet ★★ desselben Themas, die Antwort bleibt stehen
 const easy=await item('eq',1)
 await answer(easy,await right(easy))
 assert.equal(await step(easy).textContent(),'Schwerer: ★★')
 await fits('Schwerer');await shot('schwerer')
 await tap(step(easy))
 const middle=await openedFrom(easy)
 assert.deepEqual(await level(middle),['eq',2])
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.bank),String(middle))
 assert.equal(await card(easy).locator('input').inputValue(),await right(easy))
 await tap(step(easy));assert.equal(await card(middle).count(),1,'keine doppelte Karte')

 // zweimal falsch: Hinweis 1 klappt auf, Leichter führt zurück zu ★; ein Schreibfehler zählt nicht
 const hint=card(middle).locator('details').first()
 await answer(middle,'999');assert.equal(await hint.getAttribute('open'),null);assert.equal(await step(middle).count(),0)
 await answer(middle,'((');assert.equal(await hint.getAttribute('open'),null)
 await answer(middle,'998');assert.equal(await hint.getAttribute('open'),'')
 assert.equal(await step(middle).textContent(),'Leichter: ★')
 await fits('Leichter');await shot('leichter')
 // Filterwechsel zeichnet neu: Hinweis 1, „Leichter“ und „Schwerer“ bleiben
 const redraw=async()=>{await page.locator('#bank-level').selectOption('');await page.locator('#bank-level').selectOption('1');await page.locator('#bank-level').selectOption('')}
 await redraw()
 assert.equal(await hint.getAttribute('open'),'','Hinweis 1 nach Filterwechsel')
 assert.equal(await step(middle).textContent(),'Leichter: ★','Leichter nach Filterwechsel')
 assert.equal(await step(easy).textContent(),'Schwerer: ★★','Schwerer nach Filterwechsel')
 // nach richtig und wieder einmal falsch bleibt auch nach dem Neuzeichnen kein Knopf
 await answer(easy,'999');await redraw();assert.equal(await step(easy).count(),0)
 assert.equal(await card(easy).locator('details').first().getAttribute('open'),null)
 await answer(easy,await right(easy))
 await page.locator('#bank-level').selectOption('')

 await tap(step(middle))
 const back=await page.evaluate(()=>+document.activeElement.dataset.bank)
 assert.deepEqual(await level(back),['eq',1]);assert.notEqual(back,easy)

 // ★ ohne leichtere Stufe: Hinweis ja, Knopf nein
 await answer(back,'999');await answer(back,'999')
 assert.equal(await card(back).locator('details').first().getAttribute('open'),'')
 assert.equal(await step(back).count(),0)

 // ★★ → ★★★ (dort ohne Prüffeld, also auch kein Knopf)
 await answer(middle,await right(middle))
 assert.equal(await step(middle).textContent(),'Schwerer: ★★★')
 await tap(step(middle))
 const hard=await page.evaluate(()=>+document.activeElement.dataset.bank)
 assert.deepEqual(await level(hard),['eq',3]);await fits('★★★')

 // Auf ★★★ mit Prüffeld: „Noch eine ★★★“, aber nur wenn es eine zweite gibt
 const [a,b]=await page.evaluate(()=>{for(const n of [1,2])bankAdd('eq',3,'Probe '+n,'x','x=1',['a','b'],['c'],['number',1]);bankState.level='3';bankState.topic='eq';bankPage();return bankItems.slice(-2).map(q=>q.id)})
 await page.evaluate(()=>{bankOrdered.push(...bankItems.slice(-2));bankResults()})
 await answer(a,'1');assert.equal(await step(a).textContent(),'Noch eine ★★★')
 await tap(step(a));assert.equal(await card(b).count(),1)
 await page.evaluate(b=>{bankItems.splice(b,1);bankOrdered.splice(bankOrdered.findIndex(q=>q.id===b),1);bankItems.find(q=>q.topic==='eq'&&q.afb===3&&!q.check).afb=2;bankResults()},b)
 await answer(a,'1');assert.equal(await step(a).count(),0,'kein toter Knopf')

 // Lehrplan
 await page.evaluate(()=>go('plan'));await page.locator('.plan-levels').first().waitFor()
 await fits('Lehrplan');await shot('lehrplan')
 assert.deepEqual(errors,[]);await context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 try{await Promise.all(SIZES.map(size=>walk(browser,size)))}
 finally{await browser.close()}
 console.log('stufen (Browser): PASS')
})().catch(e=>{console.error(e);process.exit(1)})
