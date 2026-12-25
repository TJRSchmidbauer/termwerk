// Zwei offene Fenster mit demselben Speicher: nichts geht verloren. node tests/browser/zwei-tabs.cjs
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const NOTE='Stand aus dem anderen Fenster übernommen.'
const link=e=>url+'#t1='+Buffer.from(JSON.stringify({v:1,i:[{k:'a',t:'T',p:'',s:[e],h:''}]})).toString('base64url')

async function device(browser){
 const context=await browser.newContext({viewport:{width:1280,height:800}}),errors=[]
 context.setDefaultTimeout(8000)
 const tab=async(address=url,deaf=false)=>{
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // „taub“: das Ereignis kommt nicht an, wie bei einem eingefrorenen Hintergrund-Tab
  if(deaf)await page.addInitScript(()=>addEventListener('storage',e=>e.stopImmediatePropagation(),true))
  await page.goto(address);return page
 }
 return {context,errors,tab,done:async()=>{assert.deepEqual(errors,[]);await context.close()}}
}
const rows=p=>p.evaluate(()=>state.blocks.filter(b=>b.kind==='math').map(b=>b.steps.map(s=>estr(s.e)).join(' | ')))
const stored=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('termwerk-v1')).blocks.filter(b=>b.kind==='math').map(b=>b.steps.map(s=>estr(s.e)).join(' | ')))
const has=(list,start)=>list.filter(x=>x.startsWith(start))
const calc=(p,start,op,n)=>p.evaluate(([start,op,n])=>both(state.blocks.find(b=>b.kind==='math'&&estr(b.steps[0].e).startsWith(start)),op,N(n)),[start,op,n])
const add=(p,s)=>p.evaluate(s=>{checkpoint();const b=Object.assign(mathblock(s),placement());state.blocks.push(b);active=b.id;render();save()},s)
const toast=p=>p.locator('#toast',{hasText:NOTE})

// Der gemeldete Ablauf: Link im zweiten Fenster, dort rechnen, im ersten weiterarbeiten
async function scanned(browser){
 const d=await device(browser),one=await d.tab()
 await one.evaluate(()=>{state.settings.zoom=1.2;render();save();selected={id:state.blocks[0].id,path:'l'};checkpoint()})
 await one.evaluate(()=>{selected=null})
 const two=await d.tab(link('7x=21'))
 await two.getByRole('button',{name:'Auf dem Blatt rechnen'}).click()
 await calc(two,'7','div',7)
 await toast(one).waitFor()
 assert.equal((await rows(one)).length,2,'erstes Fenster zeigt die neue Aufgabe')
 assert.equal(await one.locator('.board .block.math').count(),2)
 assert.deepEqual(await one.evaluate(()=>[undo.length,redo.length,state.settings.zoom,active===state.blocks[0].id]),[0,0,1.2,true])
 await calc(one,'2','sub',1)
 const all=await stored(two)
 assert.match(has(all,'2')[0],/\|/);assert.match(has(all,'7')[0],/\|/);assert.equal(all.length,2)
 // Kein Hin und Her: danach schreibt keines mehr
 await one.waitForTimeout(400)
 const count=p=>p.evaluate(()=>{window.writes=0;const set=Storage.prototype.setItem;Storage.prototype.setItem=function(...a){window.writes++;return set.apply(this,a)}})
 await count(one);await count(two)
 await two.evaluate(()=>{state.settings.zoom=.8;render();save()});await one.waitForTimeout(800)
 assert.deepEqual([await one.evaluate(()=>window.writes),await two.evaluate(()=>window.writes)],[0,1])
 assert.equal(await one.evaluate(()=>state.settings.zoom),1.2,'jedes Fenster behält seinen Zoom')
 await d.done()
}
// Ereignis verspätet: vor dem Schreiben wird geprüft, beim Zurückkehren geholt
async function late(browser){
 const d=await device(browser),one=await d.tab(url,true),two=await d.tab()
 await add(two,'7x=21')
 await calc(one,'2','sub',1)
 let all=await stored(two)
 assert.equal(all.length,2,'nicht blind überschrieben');assert.match(has(all,'2')[0],/\|/)
 await toast(one).waitFor()
 await one.locator('.board .block.math').nth(1).waitFor()
 for(const [event,n] of [['focus',3],['pageshow',4],['visibilitychange',5]]){
  await add(two,n+'x=1');await one.waitForTimeout(200);assert.equal((await rows(one)).length,n-1)
  await one.evaluate(e=>(e==='visibilitychange'?document:window).dispatchEvent(new Event(e)),event)
  await one.waitForFunction(n=>state.blocks.length===n,n)
 }
 // Beide ändern dieselbe Rechnung: beide Fassungen bleiben
 await calc(two,'3','div',3);await calc(one,'3','add',2)
 all=await stored(two)
 assert.equal(has(all,'3').length,2,all.join(' / '))
 // Löschen bleibt gelöscht
 await one.evaluate(()=>deleteBlock(state.blocks.find(b=>estr(b.steps[0].e).startsWith('4')).id))
 assert.equal(has(await stored(two),'4').length,0);assert.equal(has(await stored(two),'5').length,1)
 await d.done()
}
// Fenster, Eingabe und Zug: erst danach übernehmen
async function busy(browser){
 const d=await device(browser),one=await d.tab(),two=await d.tab()
 await one.evaluate(()=>addTerm(400,300));await one.locator('#entry').fill('9x=18')
 await add(two,'7x=21');await one.waitForTimeout(700)
 assert.equal((await rows(one)).length,1,'offenes Fenster');assert.equal(await one.locator('#entry').inputValue(),'9x=18')
 await one.locator('#modalOK').click()
 await one.waitForFunction(()=>state.blocks.length===3)
 assert.equal((await stored(two)).length,3)
 await one.evaluate(()=>addTerm(400,300));await add(two,'5x=10');await one.waitForTimeout(200)
 await one.locator('#modalCancel').click();await one.waitForFunction(()=>state.blocks.length===4)
 // Notiz wird gerade getippt
 await one.evaluate(()=>addNote());await one.locator('.board textarea').fill('erst');
 await two.waitForFunction(()=>state.blocks.some(b=>b.kind==='note'))
 await one.locator('.board textarea').focus();await add(two,'6x=12');await one.waitForTimeout(700)
 assert.equal((await rows(one)).length,4,'während der Eingabe')
 await one.keyboard.type(' dann');await one.evaluate(()=>document.activeElement.blur())
 await one.waitForFunction(()=>state.blocks.filter(b=>b.kind==='math').length===5)
 // der Stand kommt vor dem Neuzeichnen an: erst greifen, wenn die Rechnung auch zu sehen ist
 await one.waitForFunction(()=>document.querySelectorAll('.board .block.math').length===5)
 assert((await one.evaluate(()=>state.blocks.find(b=>b.kind==='note').text)).includes('dann'))
 assert((await one.evaluate(()=>localStorage.getItem('termwerk-v1'))).includes('dann'))
 // Zug am Griff
 const grip=one.locator('.board .block.math [data-grip]').first(),box=await grip.boundingBox()
 await one.mouse.move(box.x+box.width/2,box.y+box.height/2);await one.mouse.down();await one.mouse.move(box.x+60,box.y+40,{steps:4})
 const x=await one.evaluate(()=>state.blocks[0].x)
 await add(two,'8x=16');await one.waitForTimeout(700)
 assert.equal((await rows(one)).length,5,'während des Zugs');assert.equal(await one.locator('.board .block.math').count(),5)
 await one.mouse.move(box.x+90,box.y+60,{steps:3});await one.mouse.up()
 await one.waitForFunction(()=>state.blocks.filter(b=>b.kind==='math').length===6)
 const end=await two.evaluate(()=>JSON.parse(localStorage.getItem('termwerk-v1')).blocks)
 assert(end[0].x>x,'verschoben bleibt verschoben');assert.equal(end.filter(b=>b.kind==='math').length,6)
 await d.done()
}
// Kaputte Werte werden nicht übernommen
async function broken(browser){
 const d=await device(browser),one=await d.tab(),two=await d.tab(url,true)
 const before=await rows(one)
 for(const bad of ['{','null','{"blocks":[{"kind":"math"}]}','{"blocks":[],"settings":{},"ink":[{"color":"red","points":[]}]}']){
  await two.evaluate(v=>localStorage.setItem('termwerk-v1',v),bad);await one.waitForTimeout(150)
  assert.deepEqual(await rows(one),before,bad);assert.equal(await toast(one).isVisible(),false)
  await one.evaluate(()=>save());assert.deepEqual(await stored(one),before)
 }
 await d.done()
}
// Rechenwege, Textaufgaben, laufende Ansichten und Beamer
async function views(browser){
 const d=await device(browser),one=await d.tab(),two=await d.tab()
 await one.evaluate(()=>wayUpdate('eq-zwei-wege-klammer',x=>{x.found=true}))
 await two.evaluate(()=>wayUpdate(wayTasks.find(t=>t.id!=='eq-zwei-wege-klammer').id,x=>{x.solved=true}))
 assert.deepEqual(await one.evaluate(()=>Object.values(wayLoad().tasks).map(x=>+x.found+2*x.solved).sort()),[1,2])
 const [a,b]=await one.evaluate(()=>[txtTasks[0].id,txtTasks[1].id])
 await one.evaluate(a=>{txtOpen(a);txtReveal();txtCheck();txtReveal();txtCheck()},a)
 assert.equal(await one.evaluate(()=>txtStage),3)
 await one.locator('#txt-term-0').fill('4x')
 await two.evaluate(b=>{txtOpen(b);txtReveal();txtCheck()},b)
 await add(two,'7x=21');await one.evaluate(()=>window.dispatchEvent(new Event('focus')));await one.waitForTimeout(700)
 assert.equal(await one.locator('#txt-term-0').inputValue(),'4x','Textaufgabe bleibt offen')
 await one.evaluate(()=>document.activeElement.blur());await one.waitForFunction(()=>state.blocks.length===2)
 assert.equal(await one.locator('#txt-term-0').inputValue(),'4x')
 assert.deepEqual(await one.evaluate(([a,b])=>[txtEntry(a).step,txtEntry(b).step],[a,b]),[3,2])
 // Dieselbe Aufgabe im anderen Fenster neu begonnen: die Ansicht folgt, statt abzubrechen
 await two.evaluate(a=>{txtOpen(a);txtRestart()},a)
 await one.waitForFunction(()=>txtStage===1)
 await one.getByRole('button',{name:'Prüfen'}).click()
 // Beamer bleibt offen
 await one.evaluate(()=>{go('board');beamOpen([state.blocks[0].id])})
 await add(two,'5x=10');await one.waitForFunction(()=>state.blocks.length===3)
 assert.equal(await one.locator('#beam[open]').count(),1)
 await d.done()
}
// Andere Ansichten bleiben, wie sie sind
async function pages(browser){
 const d=await device(browser),one=await d.tab(),two=await d.tab(),other=async s=>{await add(two,s);await toast(one).waitFor();await one.evaluate(()=>{$('#toast').hidden=true})}
 // Arbeitsblatt: es passt weiter zum verteilten QR-Code
 await one.evaluate(()=>go('sheet'));await one.getByRole('button',{name:'Zusammenstellen'}).click();await one.evaluate(()=>document.activeElement.blur())
 const sheet=()=>one.locator('#sheet5').innerText(),before=await sheet()
 await other('1x=1');assert.equal(await sheet(),before,'Arbeitsblatt')
 // Antwortfeld
 await one.evaluate(()=>go('tasks'));await one.locator('#bank-answer-0').fill('mein Antworttext');await one.evaluate(()=>document.activeElement.blur())
 await other('2x=2');assert.equal(await one.locator('#bank-answer-0').inputValue(),'mein Antworttext')
 await one.evaluate(()=>go('board'));assert.equal(await one.locator('.board .block.math').count(),3,'beim Wechsel ist der neue Stand da')
 await d.done()
}
// Lehrkraftseite: das Formular bleibt, die Knöpfe der Liste treffen nie eine falsche Aufgabe
async function teacher(browser){
 const d=await device(browser),one=await d.tab(),two=await d.tab()
 const task=t=>({title:t,grade:'7',start:'2x+1=5',goal:'x=2',help:'h',allowed:['add','sub','div']})
 await two.evaluate(x=>{state.custom=x;save()},[task('Eins'),task('Zwei'),task('Drei')]);await one.waitForFunction(()=>state.custom?.length===3)
 await one.evaluate(()=>go('teacher'));await one.locator('#maker [name="0"]').fill('Meine Stunde');await one.locator('#maker [name="2"]').fill('3x+4=19')
 await one.locator('#maker input[value="add"]').uncheck();await one.locator('#root h1').click()
 const form=()=>one.evaluate(()=>[...document.querySelectorAll('#maker input')].map(i=>i.type==='checkbox'?+i.checked:i.value).join(';'))
 const titles=()=>one.locator('.viewpage article:nth-of-type(2) p b').allTextContents(),typed=await form()
 await two.evaluate(()=>{state.custom.splice(0,1);save()});await one.waitForFunction(()=>state.custom.length===2)
 assert.equal(await form(),typed,'getippte Angaben bleiben');assert.deepEqual(await titles(),['7 · Zwei','7 · Drei'])
 // Auch wenn erst beim Speichern zusammengeführt wird
 await two.evaluate(()=>{state.custom.splice(0,1);save()});await one.evaluate(()=>save())
 assert.deepEqual(await titles(),['7 · Drei']);assert.equal(await form(),typed)
 await one.getByRole('button',{name:'Starten'}).click()
 assert.equal(await one.evaluate(()=>state.blocks.at(-1).assignment.title),'Drei')
 // Beim Bearbeiten: verschiebt sich die Liste, wird genau diese Aufgabe gespeichert
 await two.waitForFunction(()=>state.blocks.length===2)
 await two.evaluate(x=>{state.custom=x;save()},[task('Eins'),task('Zwei'),task('Drei')]);await one.waitForFunction(()=>state.custom.length===3)
 const edit=async i=>{await one.evaluate(()=>go('teacher'));await one.getByRole('button',{name:'Bearbeiten'}).nth(i).click()}
 const submit=()=>one.getByRole('button',{name:'Aufgabe speichern'}).click()
 await edit(1);await one.locator('#maker [name="0"]').fill('Zwei neu');await one.locator('#root h1').click()
 await two.evaluate(()=>{state.custom.splice(0,1);save()});await one.waitForFunction(()=>state.custom.length===2)
 await submit();assert.deepEqual(await titles(),['7 · Zwei neu','7 · Drei'])
 // Wurde sie anderswo gelöscht, entsteht eine neue; keine andere wird überschrieben
 await edit(0);await one.locator('#maker [name="0"]').fill('Zwei nochmal');await one.locator('#root h1').click()
 await two.waitForFunction(()=>state.custom[0].title==='Zwei neu');await two.evaluate(()=>{state.custom.splice(0,1);save()});await one.waitForFunction(()=>state.custom.length===1)
 await submit();assert.deepEqual(await titles(),['7 · Drei','7 · Zwei nochmal'])
 await d.done()
}
async function main(){
 const browser=await chromium.launch()
 try{for(const step of [scanned,late,busy,broken,views,pages,teacher])await step(browser)}
 finally{await browser.close()}
}
main().then(()=>console.log('zwei Fenster (Browser): PASS'),e=>{console.error(e);process.exit(1)})
