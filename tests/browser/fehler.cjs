// Typische Fehler erklären im echten Browser. Braucht Playwright: node tests/browser/fehler.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true}]

async function walk(browser,size){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch})
 context.setDefaultTimeout(8000)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url)
 const fits=async what=>assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.viewpage,.bank-task,#modal[open],#toast:not([hidden])')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.id+e.className+' '+e.scrollWidth+'>'+e.clientWidth)),[],size.name+' '+what)
 const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'fehler-'+name+'-'+size.name+'.png')})}

 // Sammlung
 await page.evaluate(()=>go('tasks'));await page.locator('#bank-topic').selectOption('eq')
 const id=await page.evaluate(()=>bankItems.find(q=>q.topic==='eq'&&q.afb===1).id)
 const card=page.locator('.bank-task[data-bank="'+id+'"]'),answer=async text=>{await card.locator('input').fill(text);await card.getByRole('button',{name:'Prüfen'}).click()}
 const feedback=card.locator('.bank-response')
 await answer('4,5')
 assert.match(await feedback.textContent(),/^Noch nicht richtig\. Was passiert ist: .*nur den ersten Summanden.* Warum das nicht gilt: .*x = 4,5/)
 await feedback.scrollIntoViewIfNeeded();await fits('Sammlung');await shot('sammlung')
 await answer('17')
 assert.equal(await feedback.textContent(),'Noch nicht richtig. Prüfe deinen Rechenweg oder öffne einen Hinweis.')
 await answer('3');assert.equal(await feedback.textContent(),'Richtig!')

 // Manuelle Zeile: abgelehnt
 await page.evaluate(()=>{go('board');const b=mathblock('3(x+4)',14,18);state.blocks=[b];active=b.id;state.settings.manual=false;render();manualEdit(b.id)})
 await page.locator('#entry').fill('3x+4');await page.locator('#entry').press('Enter')
 await page.getByText('Was passiert ist:').first().waitFor()
 await fits('Zeile abgelehnt');await shot('abgelehnt')
 assert.equal(await page.evaluate(()=>state.blocks[0].steps.length),1)
 // Manuelle Zeile: als Änderung übernommen
 await page.evaluate(()=>{closeModal();state.settings.manual=true;manualEdit(state.blocks[0].id)})
 await page.locator('#entry').fill('3x+4');await page.locator('#entry').press('Enter')
 await page.locator('#toast').getByText('Was passiert ist:').waitFor()
 await fits('Zeile übernommen');await shot('uebernommen')
 assert.equal(await page.evaluate(()=>state.blocks[0].steps.length),2)

 assert.deepEqual(errors,[],size.name)
 await context.close()
}
(async()=>{
 const browser=await chromium.launch()
 try{for(const size of SIZES)await walk(browser,size)}finally{await browser.close()}
 console.log('fehler (Browser): PASS')
})().catch(e=>{console.error(e);process.exit(1)})
