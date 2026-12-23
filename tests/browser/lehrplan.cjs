// Lehrplanfilter im echten Browser. Braucht Playwright: node tests/browser/lehrplan.cjs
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
 const tap=l=>{l=typeof l==='string'?page.locator(l):l;return size.touch?l.tap():l.click()}
 const button=name=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 const open=async()=>{await tap(button('Lernen'));await tap(page.locator('#pop6').getByRole('button',{name:'Unterricht',exact:true}));await tap(page.locator('#pop6').getByRole('button',{name:'Lehrplan',exact:true}));await page.locator('.plan-page').waitFor()}
 // nichts läuft seitlich hinaus, Knöpfe und Auswahl ab 44 px
 const fits=async what=>{
  const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.library6,.plan-page')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.className+' '+e.scrollWidth+'>'+e.clientWidth)
   .concat([...document.querySelectorAll('.plan-page button,.plan-page select')].filter(e=>e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent)))
  assert.deepEqual(bad,[],size.name+' '+what)
 }
 const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'lehrplan-'+name+'-'+size.name+'.png')})}
 const row=title=>page.locator('.plan-list li',{has:page.getByText(title)}).getByRole('button')

 await open();await fits('alles');await shot('alles')
 assert.equal(await page.locator('.plan-group').count(),10)
 await page.locator('#plan-grade').selectOption('7')
 assert.equal(await page.locator('.plan-group').count(),2)
 await page.locator('#plan-area').selectOption('M7 3')
 assert.equal(await page.locator('.plan-group h2').textContent(),'M7 3 · Lineare Gleichungen, Prozentrechnung')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'plan-area')
 await fits('M7 3');await shot('m73')

 // Sammlung gefiltert
 await tap(row('Prozentrechnung'))
 await page.locator('.bank-page').waitFor()
 assert.equal(await page.locator('#bank-topic').inputValue(),'percent')
 assert.equal(await page.locator('#bank-grade').inputValue(),'7')
 assert((await page.locator('#bank-count').textContent()).endsWith('von 9 Aufgaben'))

 // Textaufgabe
 await open()
 assert.equal(await page.locator('#plan-area').inputValue(),'M7 3','Filter bleibt')
 await tap(row('Freilichttheater'))
 assert.equal(await page.locator('.txt-page h1').textContent(),'Freilichttheater')

 // Fehlersuche im Fenster, Rechenweg und Lernkarte auf dem Blatt
 await open()
 const wrong=await page.evaluate(()=>wayTasks.find(q=>q.id==='eq-fehler-minus-vor-klammer'))
 await tap(row(wrong.title))
 await tap(page.locator('#modal .way-pick').nth(wrong.wrongIndex))
 await page.locator('#wayContinue').waitFor()
 assert.equal(await page.locator('#way-state-'+wrong.id).textContent(),await page.evaluate(id=>wayStatus(wayTask(id)),wrong.id))
 await page.keyboard.press('Escape')
 const blocks=()=>page.evaluate(()=>state.blocks.length)
 let before=await blocks()
 await tap(row('Faktor vor der Klammer'))
 await page.locator('.way-box').waitFor()
 assert.equal(await blocks(),before+1)
 await open();before=await blocks()
 await tap(row('Faktor teilen'))
 assert.equal(await page.evaluate(()=>view),'board')
 assert.equal(await blocks(),before+1)

 // Lange Gruppen mit allen Inhalten
 await open();await page.locator('#plan-grade').selectOption('')
 await page.locator('#plan-area').selectOption('');await fits('wieder alles')
 assert.deepEqual(errors,[]);await context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 try{await Promise.all(SIZES.map(size=>walk(browser,size)))}
 finally{await browser.close()}
 console.log('lehrplan (Browser): PASS')
})().catch(e=>{console.error(e);process.exit(1)})
