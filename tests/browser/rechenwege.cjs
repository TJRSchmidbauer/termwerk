// Bedienung der Rechenwege im echten Browser. Braucht Playwright: node tests/browser/rechenwege.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true},{name:'320',width:320,height:568}]
const FIRST='Gelöst. Findest du noch einen anderen Weg?',SECOND='Zwei verschiedene Wege gefunden. Vergleiche sie.'

async function session(browser,size,init){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch,acceptDownloads:true})
 context.setDefaultTimeout(10000)
 if(init)await context.addInitScript(init)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url)
 const tap=target=>{const l=typeof target==='string'?page.locator(target):target;return size.touch?l.tap():l.click()}
 const s={page,size,context,errors,tap}
 s.shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.name+'.png')})}
 s.block=()=>page.locator('.block.activeblock')
 s.rows=()=>page.evaluate(()=>find(active).steps.map(x=>estr(x.e)))
 s.toast=()=>page.locator('#toast').textContent()
 s.hush=()=>page.evaluate(()=>{document.querySelector('#toast').textContent=''})
 s.card=title=>page.locator('.way-card').filter({has:page.getByRole('heading',{name:title,exact:true})})
 s.status=title=>s.card(title).locator('.way-state').textContent()
 // kein waagrechtes Scrollen, weder auf der Seite noch im Fenster
 s.narrow=async what=>{
  const wide=await page.evaluate(()=>[document.documentElement,document.querySelector('#modal[open]'),document.querySelector('.way-page')].filter(e=>e&&e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.scrollWidth+'>'+e.clientWidth))
  assert.deepEqual(wide,[],size.name+' '+what)
 }
 s.overview=async()=>{
  await tap(page.getByRole('button',{name:'Lernen',exact:true}))
  await tap(page.locator('#pop6').getByRole('button',{name:'Rechenwege'}))
  await page.locator('.way-page').waitFor()
 }
 s.start=async title=>{await s.overview();await tap(s.card(title).getByRole('button',{name:'Auf dem Blatt rechnen'}));await s.block().waitFor()}
 // Befehlsstrich an der aktuellen Zeile
 s.command=async(op,value)=>{
  await tap(s.block().locator('.current .command10'))
  await tap('#command10panel [data-cmd="'+op+'"]')
  await page.locator('#cmd10input').fill(value)
  await page.locator('#cmd10input').press('Enter')
 }
 // Rechenzeichen antippen
 s.calc=async(...ops)=>{for(const op of ops){const before=(await s.rows()).length;await tap(s.block().locator('.current .op[data-op="'+op+'"]').first());assert.equal((await s.rows()).length,before+1,size.name+' rechnen '+op+' '+(await s.rows()).join(' / '))}}
 s.autoFlipOff=async()=>{
  await s.overview()
  await tap(page.getByRole('button',{name:'Zum Blatt',exact:true}))
  await tap(page.getByRole('button',{name:'Datei',exact:true}))
  await tap(page.locator('#pop6').getByRole('button',{name:'Hilfe',exact:true}))
  await tap(page.locator('#pop6').getByRole('button',{name:'Einstellungen'}))
  const box=page.getByRole('checkbox',{name:'Ungleichungszeichen automatisch umkehren'})
  if(await box.isChecked())await tap(box)
  assert.equal(await box.isChecked(),false)
 }
 return s
}

// Ziehen mit der Maus oder, am Handy, mit dem Finger
async function drag(s,from,to){
 await from.scrollIntoViewIfNeeded()
 const middle=async l=>{const r=await l.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
 const p=await middle(from)
 let send,down,move,up
 if(s.size.touch){
  const cdp=await s.context.newCDPSession(s.page);send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  down=()=>send('touchStart',[p]);move=m=>send('touchMove',[m]);up=()=>send('touchEnd',[])
 }else{
  down=async()=>{await s.page.mouse.move(p.x,p.y);await s.page.mouse.down()};move=m=>s.page.mouse.move(m.x,m.y);up=()=>s.page.mouse.up()
 }
 const glide=async(a,b)=>{for(let i=1;i<=10;i++)await move({x:a.x+(b.x-a.x)*i/10,y:a.y+(b.y-a.y)*i/10})}
 await down()
 // Lange Zeilen: am rechten Rand entlangziehen, bis das Ziel sichtbar ist
 const line=await from.locator('xpath=ancestor::*[contains(@class,"stepbody")]').boundingBox(),edge={x:line.x+line.width-6,y:p.y}
 let at=p
 if((await middle(to)).x>line.x+line.width-12){
  await glide(p,edge);for(let i=0;i<20&&(await middle(to)).x>line.x+line.width-30;i++)await move({x:edge.x-i%2,y:edge.y});at=edge
 }
 await glide(at,await middle(to))
 await up()
 await s.page.waitForTimeout(1000) // bis etwa 500 ms nach dem Loslassen wird der nächste Fingertipp noch verschluckt
}

async function cards(s){
 const {page,tap}=s
 await s.overview()
 assert.equal(await page.locator('.way-card').count(),24)
 await s.narrow('Übersicht');await s.shot('uebersicht')
 // jeder Startterm ist ganz zu sehen, nichts ragt aus seinem Feld
 const cut=await page.locator('.way-start').evaluateAll(list=>list.flatMap(e=>{const r=e.getBoundingClientRect(),out=[...e.querySelectorAll('*')].some(c=>{const b=c.getBoundingClientRect();return b.width&&(b.left<r.left-1||b.right>r.right+1)});return out||e.scrollWidth>e.clientWidth?[e.closest('article').querySelector('h3').textContent+' '+e.scrollWidth+'>'+e.clientWidth]:[]}))
 assert.deepEqual(cut,[],s.size.name+' abgeschnittene Startterme')
 if(s.size.width<700){await s.card('Zweimal dieselbe Zahl').scrollIntoViewIfNeeded();await s.shot('karte-startterm');await s.card('Rechnung prüfen: ein Term mit a').scrollIntoViewIfNeeded();await s.shot('karte-term-a')}
 await tap(page.getByRole('button',{name:'Klasse 8',exact:true}))
 const grades=await page.locator('.way-card .pill:nth-child(2)').allTextContents()
 assert(grades.length&&grades.every(g=>g==='Klasse 8'),grades.join())
 assert.equal(await page.evaluate(()=>document.activeElement.id),'way-grade-8')
 await s.narrow('Filter');await s.shot('filter')
 await page.locator('#way-topic').selectOption('inequality')
 assert.equal(await page.locator('.way-page h2').count(),1)
 await page.locator('#way-topic').selectOption('')
 await tap(page.getByRole('button',{name:'Alle Klassen'}))
 assert.equal(await page.locator('.way-card').count(),24)
 // Bedienelemente mindestens 44 px hoch
 const low=await page.locator('.way-page button,.way-page select').evaluateAll(list=>list.map(e=>e.getBoundingClientRect().height).filter(h=>h<43.5))
 assert.deepEqual(low,[])
}

async function twoWays(s){
 const {page,tap}=s,title='Faktor vor der Klammer'
 await s.start(title)
 await s.command('div','4');await s.calc('l','h');await s.command('add','3');await s.calc('l','h');assert.equal(await s.toast(),FIRST)
 await s.overview();assert.equal(await s.status(title),'1 Weg gefunden')
 await tap(s.card(title).getByRole('button',{name:'Wege ansehen'}))
 assert.equal(await page.locator('#modal .way-empty').count(),1)
 assert(await page.evaluate(()=>!!document.activeElement.closest('#modal')),'Fokus im Fenster')
 assert.equal(await page.evaluate(()=>document.querySelector('#modal').scrollTop),0,'Fenster beginnt oben')
 // schreibgeschützt: Überfahren zeigt keine Umrandung
 const node=page.locator('#modal .way-line .node').first(),box=await node.boundingBox()
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 assert.equal(await page.locator('#modal .node:hover').count(),0)
 await s.narrow('ein Weg');await s.shot('ein-weg')
 await tap('#modalCancel')
 await tap(page.getByRole('button',{name:'Zum Blatt',exact:true}))
 await tap(s.block().getByRole('button',{name:'Neu beginnen'}))
 await s.hush()
 await s.calc('l','lb');await s.command('add','12');await s.calc('l','h');await s.command('div','4');await s.calc('l','h')
 assert.equal(await s.toast(),SECOND)
 await tap(s.block().getByRole('button',{name:'Wege ansehen'}))
 assert.equal(await page.locator('#modal .way-empty').count(),0)
 const [a,b]=await Promise.all([0,1].map(i=>page.locator('#modal .way-col').nth(i).boundingBox()))
 if(s.size.width>=1280)assert(b.x>=a.x+a.width&&Math.abs(a.y-b.y)<2,'nebeneinander '+JSON.stringify([a,b]))
 else assert(b.y>=a.y+a.height&&Math.abs(a.x-b.x)<2,'untereinander '+JSON.stringify([a,b]))
 await s.narrow('beide Wege');await s.shot('beide-wege')
 await tap('#modalCancel')
}

async function locked(s){
 const {page,tap}=s,refused=async what=>{
  assert((await s.toast()).startsWith('Gesperrt: Teilen'),what+': '+await s.toast())
  assert.equal((await s.rows()).length,1,what);await s.hush()
 }
 // Gegenprobe: dasselbe Ziehen rechnet bei einer freien Aufgabe
 await s.start('Faktor vor der Klammer')
 await drag(s,s.block().locator('.current .node[data-path="la"]'),s.block().locator('.current [data-path="h"]'))
 assert.equal((await s.rows()).length,2,s.size.name+' Ziehen ohne Sperre')
 await s.start('Ohne Teilen')
 await s.shot('sperre')
 await s.command('div','5');await refused('Befehlsstrich')
 // auch das Gleichheitszeichen ist Gegenseite (am Handy liegt daneben eine Tauschzone, daher nur mit der Maus)
 if(s.size.width>=1280){await drag(s,s.block().locator('.current .node[data-path="la"]'),s.block().locator('.current [data-rel]'));await refused('Ziehen auf =')}
 await drag(s,s.block().locator('.current .node[data-path="la"]'),s.block().locator('.current [data-path="h"]'));await refused('Ziehen')
 await page.evaluate(()=>document.querySelector('#toast').textContent='')
 await tap(page.getByRole('button',{name:'Werkzeuge',exact:true}))
 await tap(page.locator('#pop6').getByRole('button',{name:'Anordnen'}))
 await tap(page.locator('#pop6').getByRole('button',{name:'Rechenaktionen'}))
 const divide=page.locator('#pop6, #panel').getByRole('button',{name:/^(:|Dividieren)$/}).filter({visible:true}).first()
 // Die Rechenleiste bietet das Teilen gar nicht an; der Grund steht an der Aufgabe
 assert.equal(await divide.isDisabled(),true)
 assert.equal(await s.block().locator('.way-lock').textContent(),'Gesperrt: Teilen')
 assert.equal((await s.rows()).length,1)
 await s.narrow('Sperre')
}

// Ohne Ziehen: nur Befehlsstrich und Antippen der Rechenzeichen führen bis zur Lösung
async function tapOnly(s){
 await s.start('Ohne Teilen')
 await s.command('mul','1/5');await s.calc('l','h')
 await s.shot('kehrbruch-gekuerzt')
 await s.command('sub','2');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'x = 7');assert.equal(await s.toast(),'Gelöst.')
 await s.shot('ohne-teilen-geloest')
 await s.start('Nenner mit x')
 await s.command('div','3');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'2/(x - 2) = 1')
 await s.command('mul','x-2');await s.command('add','2');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'4 = x');assert.equal(await s.toast(),FIRST)
 await s.narrow('Nenner mit x');await s.shot('nenner-geloest')
}

// Am Handy ist jede Startzeile und jede Zeile der Musterwege ganz zu sehen
async function visible(s){
 const {page}=s
 await s.start('Ohne Teilen')
 const result=await page.evaluate(()=>{
  const kept=state.blocks,current=active,out=[];let count=0
  for(const task of wayTasks){
   const lines=[...new Set([task.start,...(task.routes||[[task.lines[task.wrongIndex-1],...task.correction]]).flat()])]
   const b=wayBlock(task);b.x=14;b.y=18;b.steps=lines.map((text,i)=>({e:parse(text),why:i?'':'Start'}))
   state.blocks=[b];active=b.id;render();count++
   const view=document.querySelector('.viewport').getBoundingClientRect(),right=Math.min(innerWidth,view.right)
   document.querySelectorAll('.block .step').forEach((step,i)=>{
    const body=step.querySelector('.stepbody').getBoundingClientRect(),limit=Math.min(body.right,right)
    const cut=(list,edge)=>[...step.querySelectorAll(list)].some(n=>{const r=n.getBoundingClientRect();return r.width&&(r.right>edge+1||r.left<view.left-1)})
    if(cut('.formula *',limit)||cut('.way-tools button,.command10,.stepmenu',right))out.push(task.id+': '+lines[i])
   })
  }
  state.blocks=kept;active=current;render()
  return {count,out}
 })
 assert.deepEqual(result,{count:24,out:[]},s.size.name)
}

// ein neu gestarteter Block verdeckt keinen früheren Rechenweg
async function uncovered(s){
 await s.start('Ohne Teilen')
 const hidden=await s.page.evaluate(()=>{const box=e=>e.getBoundingClientRect(),n=box(document.querySelector('.block.activeblock'));return [...document.querySelectorAll('.block:not(.activeblock)')].map(box).filter(r=>r.left<n.right-1&&r.right>n.left+1&&r.top<n.bottom-1&&r.bottom>n.top+1).length})
 assert.equal(hidden,0,s.size.name+' verdeckt')
}

async function signs(s){
 const {page,tap}=s
 await s.autoFlipOff()
 const choose=async sign=>{const b=page.locator('#modal [data-sign="'+sign+'"]');await b.waitFor();await tap(b)}
 await s.start('Ohne Addieren')
 const merge=async(a,b)=>{const n=(await s.rows()).length,node=p=>s.block().locator('.current .node[data-path="'+p+'"]');await drag(s,node(a),node(b));assert.equal((await s.rows()).length,n+1,s.size.name+' Zusammenziehen '+(await s.rows()).join(' / '))}
 await s.command('sub','x');await merge('lb','lab');await merge('hb','haa')
 await s.command('sub','7');await merge('lb','laa');await s.calc('h')
 await s.command('div','(-4)');await choose('≥');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'x ≥ 3');assert.equal(await s.toast(),'Gelöst.')
 await s.overview();assert.equal(await s.status('Ohne Addieren'),'gelöst')
 // Zwei Wege mit negativem Faktor
 await s.start('Negativer Faktor')
 await s.command('div','(-2)');await choose('>');await s.calc('l','h');await s.command('add','4');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'x > 1');assert.equal(await s.toast(),FIRST)
}

async function roots(s){
 const {page,tap}=s,title='Erst plus oder erst durch'
 const root=async()=>{
  await tap(page.getByRole('button',{name:'Werkzeuge',exact:true}))
  await tap(page.locator('#pop6').getByRole('button',{name:'Anordnen'}))
  await tap(page.locator('#pop6').getByRole('button',{name:'Rechenaktionen'}))
  await tap(page.getByRole('button',{name:/Wurzel/}).filter({visible:true}).first())
  if(await page.locator('#modalOK').isVisible())await tap('#modalOK')
 }
 await s.start(title)
 await s.command('add','18');await s.calc('l','h');await s.command('div','2');await s.calc('l','h')
 await root()
 assert.equal((await s.rows()).at(-1),'x = ±3',(await s.rows()).join(' / '));assert.equal(await s.toast(),FIRST)
 await s.overview();assert.equal(await s.status(title),'1 Weg gefunden')
}

async function keyboard(s){
 const {page}=s,title='Rechnung prüfen: x auf beiden Seiten'
 const tabTo=async selector=>{
  for(let i=0;i<200;i++){
   if(await page.evaluate(q=>!!document.activeElement?.matches(q),selector))return
   await page.keyboard.press('Tab')
  }
  assert.fail(s.size.name+' nicht per Tab erreichbar: '+selector)
 }
 const enter=()=>page.keyboard.press('Enter')
 await s.overview()
 await tabTo('button[onclick="wayOpen(\'eq-fehler-zahl-wegschaffen\')"]');await enter()
 assert(await page.evaluate(()=>!!document.activeElement.closest('#modal')),'Fokus im Fenster')
 const text='Links wird 5 addiert, rechts aber 5 subtrahiert.'
 assert(!(await page.locator('#modal').innerHTML()).includes(text))
 await s.narrow('vor dem Fund');await s.shot('fehler-vorher')
 await tabTo('#modal li:nth-child(1) .way-pick');await enter()
 assert.equal(await page.locator('#wayFeedback').textContent(),'Das ist die Aufgabenstellung. Suche in den Zeilen darunter.')
 await tabTo('#modal li:nth-child(2) .way-pick');await enter()
 assert.equal(await page.locator('#wayFeedback').textContent(),'Diese Zeile folgt richtig aus der vorigen.')
 assert(await page.evaluate(()=>document.activeElement.matches('#modal li:nth-child(2) .way-pick')),'Fokus bleibt')
 await tabTo('#modal li:nth-child(3) .way-pick');await enter()
 assert((await page.locator('#wayResult').textContent()).includes(text))
 assert.equal(await page.locator('#modal .way-wrong .way-mark').textContent(),'Hier steckt der Fehler')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'wayContinue')
 // nach dem Fund: keine Such-Hilfen mehr, die Karte dahinter zeigt den Stand
 assert.equal(await page.locator('#modal summary').count(),0)
 assert.equal(await s.status(title),'Fehler gefunden')
 await s.narrow('nach dem Fund');await s.shot('fehler-nachher')
 await enter()
 await s.block().waitFor();assert.deepEqual(await s.rows(),['4·x - 5 = 11'])
 const box=s.block().locator('.way-box')
 assert.equal(await box.locator('p').first().textContent(),'Rechne von hier aus richtig weiter.')
 assert.equal(await box.locator('.pill').textContent(),'Fehler gefunden')
 assert.equal(await box.locator('summary').count(),0)
 await s.shot('kasten-nach-fund')
 const command=async value=>{
  await tabTo('.block.activeblock .current .command10');await enter()
  await tabTo('#cmd10input');await page.keyboard.type(value);await enter()
 }
 // Die Rechenzeichen der Zeile sind (wie überall auf dem Blatt) nur anzutippen
 await command('+5');await s.calc('l','h');await command(':4');await s.calc('l','h')
 assert.equal((await s.rows()).at(-1),'x = 4');assert.equal(await s.toast(),'Gelöst.')
 await s.overview();assert.equal(await s.status(title),'gelöst')
 // erneut geöffnet: direkt der Fund
 await s.tap(s.card(title).getByRole('button',{name:'Rechnung prüfen'}))
 assert((await page.locator('#wayResult').textContent()).includes(text))
 await s.tap('#modalCancel')
}

async function reload(s){
 await s.page.reload();await s.overview()
 assert.equal(await s.status('Faktor vor der Klammer'),'2 Wege gefunden')
 assert.equal(await s.status('Rechnung prüfen: x auf beiden Seiten'),'gelöst')
 assert.equal(await s.status('Negativer Faktor'),'1 Weg gefunden')
 await s.narrow('nach dem Neuladen')
}

async function fileAndHistory(s){
 const {page,tap}=s
 const fileMenu=async name=>{await tap(page.getByRole('button',{name:'Datei',exact:true}));await tap(page.locator('#pop6').getByRole('button',{name,exact:true}))}
 await s.start('Ohne Subtrahieren')
 await s.command('add','3x');await s.calc('l','h');await s.command('div','5');await s.calc('l','h')
 assert.equal(await s.toast(),'Gelöst.')
 const solved=(await s.rows()).length
 await tap(page.getByRole('button',{name:'Rückgängig',exact:true}));assert.equal((await s.rows()).length,solved-1)
 await s.overview();assert.equal(await s.status('Ohne Subtrahieren'),'gelöst')
 await tap(page.getByRole('button',{name:'Zum Blatt',exact:true}))
 await tap(page.getByRole('button',{name:'Wiederholen',exact:true}));assert.equal((await s.rows()).length,solved)
 // speichern und wieder öffnen
 const boxes=await page.locator('.way-box').count()
 const saving=page.waitForEvent('download');await fileMenu('Speichern')
 const file=await (await saving).path()
 await fileMenu('Neues Blatt');await tap('#modalOK')
 assert.equal(await page.locator('.way-box').count(),0)
 const choosing=page.waitForEvent('filechooser');await fileMenu('Öffnen')
 page.once('dialog',d=>d.accept())
 await (await choosing).setFiles({name:'blatt.json',mimeType:'application/json',buffer:fs.readFileSync(file)})
 await page.locator('.way-box').first().waitFor()
 assert.equal(await page.locator('.way-box').count(),boxes)
 const block=page.locator('.block').filter({hasText:'Ohne Subtrahieren'}),id=await block.getAttribute('data-id')
 assert.equal(await page.evaluate(i=>find(i).steps.length,id),solved)
 await tap(block.getByRole('button',{name:'Neu beginnen'}))
 assert.equal(await page.evaluate(i=>find(i).steps.length,id),1)
}

async function print(s){
 const {page}=s
 const buttons=()=>page.locator('.way-box button,.way-page button,.way-page select').filter({visible:true}).count()
 await page.getByRole('button',{name:'Zum Blatt',exact:true}).click().catch(()=>{})
 await s.start('Ohne Teilen')
 assert(await buttons()>0)
 await page.emulateMedia({media:'print'});assert.equal(await buttons(),0,'Blatt')
 await page.emulateMedia({media:'screen'});await s.overview()
 await page.emulateMedia({media:'print'});assert.equal(await buttons(),0,'Übersicht')
 await page.emulateMedia({media:'screen'})
}

async function noStorage(browser){
 const s=await session(browser,SIZES[0],()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('gesperrt','SecurityError')}}))
 await s.start('Ohne Teilen')
 await s.command('mul','1/5');await s.calc('h')
 await drag(s,s.block().locator('.current .node[data-path="lb"]'),s.block().locator('.current .node[data-path="laa"]'))
 await s.calc('l');await s.command('sub','2');await s.calc('l','h')
 assert.equal(await s.toast(),'Gelöst.')
 await s.overview();assert.equal(await s.status('Ohne Teilen'),'gelöst')
 assert.deepEqual(s.errors,[],'ohne Speicher');await s.context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 const run=async(name,fn)=>{try{await fn();console.log('ok',name)}catch(e){console.log('FEHLER',name,'\n ',e.message.split('\n').slice(0,12).join('\n  '));process.exitCode=1}}
 await Promise.all([...SIZES.map(size=>run(size.name,async()=>{
  const s=await session(browser,size)
  try{
   for(const step of [cards,twoWays,locked,uncovered,signs,roots,keyboard,reload,...(size.width>=390?[tapOnly]:[]),...(size.width<700?[visible]:[]),...(size.width===1280?[fileAndHistory,print]:[])])await step(s).catch(e=>{e.message=step.name+': '+e.message;throw e})
   assert.deepEqual(s.errors,[],'Konsole')
  }catch(e){await s.shot('fehlschlag');throw e}
 })),run('ohne localStorage',()=>noStorage(browser))])
 await browser.close()
 console.log(process.exitCode?'FAIL':'PASS')
})()
