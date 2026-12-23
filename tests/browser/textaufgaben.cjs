// Textaufgaben im echten Browser. Braucht Playwright: node tests/browser/textaufgaben.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true},{name:'320',width:320,height:568}]

async function session(browser,size,init){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch})
 context.setDefaultTimeout(8000)
 if(init)await context.addInitScript(init)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>{errors.push('Dialog: '+d.message());d.dismiss()})
 await page.goto(url)
 const tap=l=>{l=typeof l==='string'?page.locator(l):l;return size.touch?l.tap():l.click()}
 const s={page,context,errors,tap,size}
 s.button=name=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 s.press=name=>tap(s.button(name))
 s.menu=async()=>{await s.press('Lernen');await tap(page.locator('#pop6').getByRole('button',{name:'Üben',exact:true}));await tap(page.locator('#pop6').getByRole('button',{name:'Textaufgaben',exact:true}))}
 s.shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.name+'.png')})}
 s.say=()=>page.locator('#txt-say').textContent()
 s.stage=()=>page.locator('.txt-now h2').textContent().then(t=>Number(t[0]))
 s.task=id=>page.evaluate(id=>txtTask(id),id)
 s.open=async id=>{await s.press('Alle Textaufgaben');await tap(page.locator('.txt-card',{has:page.locator('h3',{hasText:(await s.task(id)).title})}).getByRole('button',{name:'Aufgabe öffnen'}))}
 // kein waagrechtes Scrollen, Knöpfe ab 44 px
 s.fits=async what=>{
  const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.txt-page,.txt-stick')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.className+' '+e.scrollWidth+'>'+e.clientWidth)
   .concat([...document.querySelectorAll('.txt-page button,.txt-page summary,.txt-option,.txt-page input[type=text],.txt-box button')].filter(e=>e.offsetParent).filter(e=>e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent)))
  assert.deepEqual(bad,[],size.name+' '+what)
 }
 s.check=()=>s.press('Prüfen')
 s.marks=async q=>{
  const keys=[...q.text.matchAll(/\{[^|}]*\|([^}]*)\}/g)].map(m=>m[1])
  for(let i=0;i<keys.length;i++)if(keys[i]!=='-')await tap('#txt-mark-'+i)
  await s.check()
 }
 s.pick=async label=>{await tap(page.locator('.txt-option',{has:page.getByText(label,{exact:true})}));await s.check()}
 s.terms=async(m,shot)=>{for(let i=0;i<m.terms.length;i++)await page.locator('#txt-term-'+i).fill(m.terms[i][1]);if(shot)await s.shot(shot);await s.check()}
 s.equation=async(eq,shot)=>{await page.locator('#txt-eq').fill(eq);if(shot)await s.shot(shot);await s.check()}
 s.answer=async v=>{await page.locator('#txt-answer').fill(v);await s.check()}
 // ab Stufe 2 bis zur Antwort
 s.solve=async(q,m)=>{
  assert.equal(await s.stage(),2,q.id);await s.pick(m.label)
  assert.equal(await s.stage(),3,q.id);await s.terms(m)
  assert.equal(await s.stage(),4,q.id+' '+await s.say());await s.equation(m.eqs[0])
  assert.equal(await s.stage(),5,q.id+' '+await s.say());await s.answer(q.answer.value)
  assert.equal(await page.locator('.txt-done').textContent(),'Richtig gelöst. Antwort: '+q.answer.value+' '+q.answer.unit,q.id)
  assert((await page.locator('.txt-now').textContent()).includes('Probe:'),q.id)
 }
 return s
}

// Jede Aufgabe mit jedem Modell bis zum Ende
async function everyTask(browser){
 const s=await session(browser,SIZES[0]),{page,tap}=s
 await s.menu()
 assert.equal(await page.locator('.txt-card').count(),12)
 await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
 const tasks=await page.evaluate(()=>txtTasks)
 for(const [n,q] of tasks.entries()){
  if(n)await s.open(q.id)
  await s.marks(q)
  for(const [i,m] of q.models.entries()){
   if(i){
    await s.press('Stufe 2 wieder öffnen');await s.pick(m.label)
    assert((await page.locator('.txt-now').textContent()).includes('ist jetzt etwas anderes'),q.id)
    assert.equal(await page.locator('#txt-term-0').inputValue(),'',q.id+' Terme zurückgesetzt')
    assert.equal(await page.locator('#txt-status').textContent(),'gelöst')
    await s.press('Stufe 2 wieder öffnen')
   }
   await s.solve(q,m)
  }
  await s.fits(q.id)
 }
 await s.press('Alle Textaufgaben')
 assert.equal(await page.locator('.txt-card .pill',{hasText:'gelöst'}).count(),12)
 assert.deepEqual(s.errors,[]);await s.context.close()
}

// Fehler, Hilfe, Zeigen, Neuladen, Blatt und zurück
async function walk(browser,size){
 const s=await session(browser,size),{page,tap}=s
 await s.menu()
 await s.fits('Übersicht');await s.shot('uebersicht')
 await s.press('Klasse 9');assert.equal(await page.locator('.txt-card').count(),3)
 await s.press('gelöst');assert.equal(await page.locator('.txt-card').count(),0)
 await s.press('Jeder Stand');await s.press('Alle Klassen');assert.equal(await page.locator('.txt-card').count(),12)

 // Theater: Stufe 1 mit Fehlern
 const q=await s.task('text-theater'),m=q.models[0]
 await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
 assert.equal(await page.locator('details[open]').count(),0,'Hilfe nur auf Wunsch')
 await s.fits('Stufe 1');await s.shot('stufe1')
 await tap('#txt-mark-0');await tap('#txt-mark-4')
 assert.equal(await page.locator('#txt-mark-4').getAttribute('aria-pressed'),'true')
 await s.check()
 assert.equal(await s.say(),'Eine Angabe brauchst du nicht. Es fehlt noch eine Angabe.')
 assert(await page.locator('#txt-reveal').isHidden())
 await tap('#txt-mark-4');await s.check()
 assert.equal(await s.say(),'Es fehlt noch eine Angabe.')
 await s.shot('fehler')
 await tap(page.locator('.txt-now summary'));assert.equal(await page.locator('.txt-now details[open]').count(),1)
 // Neuladen mitten in der Stufe behält die Auswahl
 await page.reload();await s.menu()
 assert.equal(await page.locator('.txt-card .pill',{hasText:'begonnen'}).count(),1)
 await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
 assert.equal(await page.locator('#txt-mark-0').getAttribute('aria-pressed'),'true')
 await s.check();await s.check();await s.press('Zeigen');await s.check()
 assert.equal(await s.stage(),2)
 // Stufe 2: falsche Wahl zeigt den Satz
 await s.fits('Stufe 2');await s.shot('stufe2')
 await s.check();assert.equal(await s.say(),'Wähle zuerst aus, was x sein soll.')
 await s.pick(q.wrong[0][0]);assert.equal(await s.say(),q.wrong[0][1])
 await s.pick(m.label)
 // Stufe 3
 await page.locator('#txt-term-0').fill('x-5');await page.locator('#txt-term-1').fill('7x')
 await s.check()
 assert.equal(await page.locator('#txt-result-0').textContent(),'Dieser Term passt noch nicht.')
 assert.equal(await page.locator('#txt-result-1').textContent(),'Passt.')
 await s.shot('stufe3-fehler')
 await page.reload();await s.menu();await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
 assert.equal(await s.stage(),3);assert.equal(await page.locator('#txt-term-0').inputValue(),'x-5','Neuladen mitten in Stufe 3')
 await s.terms(m,'stufe3')
 // Stufe 4: Tasten, schon gelöst, falsch, Zeigen
 assert.equal(await s.stage(),4)
 await s.fits('Stufe 4');await s.shot('stufe4')
 await s.equation('x=3');assert.equal(await s.say(),'Das ist schon die Lösung. Stelle zuerst die Gleichung aus dem Text auf.')
 await s.equation('7x=45');assert(!/\d/.test(await s.say()));assert(await page.locator('#txt-reveal').isVisible())
 await s.shot('stufe4-fehler')
 await page.locator('#txt-eq').fill('')
 const found=page.locator('.txt-found button')
 await tap(found.nth(1));await tap(s.button('plus'));await tap(found.nth(2));await tap(s.button('ist gleich'))
 await page.locator('#txt-eq').press('End');await page.keyboard.type('45')
 assert.equal(await page.locator('#txt-eq').inputValue(),'7x+12(5-x)=45')
 assert.equal(await page.locator('#txt-preview-eq .formula').count(),1)
 await page.locator('#txt-eq').press('Enter')
 assert.equal(await s.stage(),5,await s.say())
 // Stufe 5: aufs Blatt, rechnen, zurück
 await s.fits('Stufe 5');await s.shot('stufe5')
 const before=await page.evaluate(()=>state.blocks.length)
 await s.press('Auf dem Blatt rechnen')
 const box=page.locator('.txt-box')
 await box.waitFor();assert((await box.textContent()).includes('x ist die Anzahl der Kinderkarten.'))
 assert.deepEqual(await page.evaluate(()=>{const b=state.blocks.at(-1);return [state.blocks.length,b.text,estr(b.steps[0].e),!!b.assignment]}),[before+1,{id:'text-theater'},'7·x + 12·(5 - x) = 45',false])
 await s.fits('Blatt');await s.shot('blatt')
 await s.press('Zurück zur Aufgabe');assert.equal(await s.stage(),5)
 await s.press('Auf dem Blatt rechnen')
 assert.equal(await page.evaluate(()=>state.blocks.length),before+1,'dieselbe Gleichung nur einmal')
 await s.press('Rückgängig');assert.equal(await page.evaluate(()=>state.blocks.length),before)
 await s.press('Wiederholen');await s.press('Zurück zur Aufgabe')
 await s.answer('2');assert.equal(await s.say(),'Prüfe, wonach gefragt ist.')
 await s.answer('3 Euro');assert.equal(await s.say(),'Prüfe die Einheit. Welche gemeint ist, steht neben dem Feld.')
 await s.answer('4');await s.shot('stufe5-fehler')
 await s.answer('3 Kinderkarten')
 await page.locator('.txt-done').waitFor()
 await s.fits('gelöst');await s.shot('geloest')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'txt-h5','Fokus bleibt bei der Stufe')
 await page.reload();await s.menu();await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
 assert.equal(await page.locator('.txt-done').count(),1,'gelöst bleibt nach Neuladen')
 // Ein geleertes Feld zählt als leer, nicht als die alte Gleichung
 await s.press('Stufe 4 wieder öffnen');await s.equation('')
 assert.equal(await s.stage(),4);assert.equal(await s.say(),'Hier fehlt noch deine Eingabe.')
 await s.press('Stufe 5 wieder öffnen');assert.equal(await page.locator('.txt-done').count(),1)
 // Zahl und Einheit bleiben in einer Zeile
 assert(!/\d (€|kg|m|Uhr)/.test(await page.locator('.txt-text').textContent()))

 // Nach dem Lösen noch einmal aufs Blatt, ohne zweiten Block
 const blocks=await page.evaluate(()=>state.blocks.length)
 await s.press('Auf dem Blatt rechnen');await box.waitFor()
 assert.equal(await page.evaluate(()=>state.blocks.length),blocks)
 await s.press('Zurück zur Aufgabe')

 // Leere und unlesbare Antworten zählen: „Zeigen“ erscheint
 await s.open('text-rad')
 await s.check();await s.check();await s.press('Zeigen');await s.check()
 await s.check();await s.check();assert(await page.locator('#txt-reveal').isVisible(),'Stufe 2 ohne Wahl');await s.press('Zeigen');await s.check()
 const rad=await s.task('text-rad');await s.terms(rad.models[0]);await s.equation('4x=20')
 assert.equal(await s.say(),'Du hast schon weitergerechnet. Stelle zuerst die Gleichung mit den Angaben aus dem Text auf.')
 await s.equation('4x+6=26')
 await s.answer('');assert.equal(await s.say(),'Hier fehlt noch deine Antwort.')
 await s.answer('fünf');assert(await page.locator('#txt-reveal').isVisible(),'Zeigen nach leer und unlesbar')
 await s.answer('5 h');await page.locator('.txt-done').waitFor()

 // t als Variable, Ungleichung und Bruchgleichung: Zeigen führt überall ans Ziel
 for(const id of ['text-fall','text-aufzug','text-bus','text-garten','text-becken']){
  await s.open(id)
  for(let k=1;k<=4;k++){
   assert.equal(await s.stage(),k,id)
   if(k===1){await s.check();await s.check()}
   else if(k===2){await s.pick((await s.task(id)).wrong[0][0]);await s.check()}
   else{await s.check();await s.check()}
   await s.press('Zeigen')
   await s.fits(id+' Zeigen '+k)
   if(id==='text-garten')await s.shot('garten-stufe'+k)
   await s.check()
  }
  if(id==='text-aufzug'){await s.answer('14,86');assert.equal(await s.say(),(await s.task(id)).answerHint)}
  if(id==='text-garten'){await s.answer('-12');assert.equal(await s.say(),'Eine Breite kann nicht negativ sein.')}
  if(id==='text-bus'){await s.press('Auf dem Blatt rechnen');await tap(page.locator('.txt-box').last().getByRole('button',{name:'Zurück zur Aufgabe'}));assert.equal(await page.locator('.txt-page h1').textContent(),(await s.task(id)).title)}
  await s.answer((await s.task(id)).answer.value)
  await page.locator('.txt-done').waitFor()
  await s.fits(id);await s.shot(id)
 }
 // „:“ und x im Nenner bis zum Ende, samt Rechnen auf dem Blatt
 for(const [id,terms,eq] of [['text-garten',['x+5','x·(x+5)'],'x+5=84:x'],['text-becken',['x:6','x:3','1'],'1:6+1:3=1:x']]){
  await s.open(id);await s.press('Von vorn beginnen')
  const q=await s.task(id);await s.marks(q);await s.pick(q.models[0].label)
  for(let i=0;i<terms.length;i++)await page.locator('#txt-term-'+i).fill(terms[i])
  assert.equal(await page.locator('#txt-preview-0 .formula').count(),1,id+' Vorschau');await s.check()
  await s.equation(eq);assert.equal(await s.stage(),5,await s.say())
  await s.press('Auf dem Blatt rechnen')
  const mine=page.locator('.txt-box').last();await mine.waitFor()
  assert((await mine.textContent()).includes('x ist '+q.models[0].label),id)
  // mit x malnehmen geht auf dem Blatt
  assert.equal(await page.evaluate(()=>{const b=state.blocks.at(-1);both(b,'mul',V('x'));return b.steps.length}),2,id)
  await tap(mine.getByRole('button',{name:'Zurück zur Aufgabe'}))
  await s.answer(q.answer.value);await page.locator('.txt-done').waitFor()
 }

 // Teilen: Karte und Aufgabenseite, Empfang öffnet die Aufgabe
 await s.press('Als QR-Code teilen')
 await page.locator('#modal[open] .share-code svg').waitFor()
 const link=await page.locator('#shareUrl').inputValue()
 assert.deepEqual(await page.evaluate(v=>shareDecode(v),link),[{k:'x',id:'text-becken'}])
 await page.keyboard.press('Escape')
 await page.goto(url+link.slice(link.indexOf('#')))
 await page.getByRole('heading',{name:'Aufgaben für dich'}).waitFor()
 await s.press('Aufgabe öffnen')
 assert.equal(await page.locator('.txt-page h1').textContent(),'Zwei Zuläufe')
 await s.press('Von vorn beginnen');assert.equal(await s.stage(),1);assert.equal(await page.locator('#txt-status').textContent(),'gelöst')
 assert.deepEqual(s.errors,[]);await s.context.close()
}

// Kaputter und gesperrter Speicher
async function broken(browser){
 for(const init of [
  "localStorage.setItem('termwerk-text-v1','{\"text-theater\":{\"step\":5,\"model\":\"0\",\"marks\":7,\"draft\":{\"terms\":5}},\"x\":1}')",
  "localStorage.setItem('termwerk-text-v1','kaputt')",
  "Storage.prototype.setItem=()=>{throw Error('voll')}",
 ]){
  const s=await session(browser,SIZES[0],init),{page,tap}=s
  await s.menu();await tap(page.locator('.txt-card').first().getByRole('button',{name:'Aufgabe öffnen'}))
  const q=await s.task('text-theater')
  if(await s.stage()===2)await s.press('Stufe 1 wieder öffnen') // der brauchbare Rest bleibt
  await s.marks(q);await s.solve(q,q.models[0])
  assert.deepEqual(s.errors,[],init);await s.context.close()
 }
}

;(async()=>{
 const browser=await chromium.launch()
 try{await Promise.all([everyTask(browser),broken(browser),...SIZES.map(size=>walk(browser,size))])}
 finally{await browser.close()}
 console.log('textaufgaben (Browser): PASS')
})().catch(e=>{console.error(e);process.exit(1)})
