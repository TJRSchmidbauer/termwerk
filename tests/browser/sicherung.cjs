// Seite „App und Sicherung“ im echten Browser. node tests/browser/sicherung.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true},{name:'320',width:320,height:568,touch:true}]

async function session(browser,size,init){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch,acceptDownloads:true})
 context.setDefaultTimeout(8000)
 if(init)await context.addInitScript(init)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>{s.dialogs.push(d.message());d.accept()})
 await page.goto(url)
 const tap=l=>{l=typeof l==='string'?page.locator(l):l;return size.touch?l.tap():l.click()}
 const s={page,context,errors,tap,size,dialogs:[]}
 s.button=name=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 s.press=name=>tap(s.button(name))
 s.menu=async()=>{await s.press('Datei');await tap(page.locator('#pop6').getByRole('button',{name:'Hilfe',exact:true}));await tap(page.locator('#pop6').getByRole('button',{name:'App und Sicherung',exact:true}))}
 s.load=async(body,name='x.json')=>{const [chooser]=await Promise.all([page.waitForEvent('filechooser'),s.press('Sicherung laden')]);await chooser.setFiles({name,mimeType:'application/json',buffer:Buffer.from(body)});await page.waitForTimeout(200)}
 s.said=()=>page.locator('#backupSaid').textContent()
 s.shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.name+'.png'),fullPage:true})}
 s.fits=async what=>{
  const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.backup-page,dialog[open]')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.scrollWidth+'>'+e.clientWidth)
   .concat([...document.querySelectorAll('.backup-page button,dialog[open] button')].filter(e=>e.offsetParent).filter(e=>e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent)))
  assert.deepEqual(bad,[],size.name+' '+what)
 }
 return s
}
// Ein reicher Stand, mit den Funktionen der App erzeugt
const rich=()=>{
 state.blocks=[];state.title='Mein Blatt'
 const add=s=>{const b=Object.assign(mathblock(s),placement());state.blocks.push(b);active=b.id;render();return b}
 const a=add('2x+1=5');both(a,'sub',N(1));both(a,'div',N(2))
 const u=add('3-2x<7');state.settings.autoFlip=true;both(u,'sub',N(3));both(u,'div',N(-2))
 const q=add('x(x-2)=3(x-2)');both(q,'div',parse('x-2').l);$('#modalOK')?.click()
 add('x+y=5');add('x-y=1');rawCombine(state.blocks.at(-2),state.blocks.at(-1))
 const w=add('x^2=9');rootCases(w)
 shareLay([{k:'a',t:'Mit Ziel',p:'Lies genau.',s:['4x=8'],h:'Tipp',g:'x=2',o:['div']},{k:'r',t:'Weg',l:[['sqrt(2)x≤-3/4',''],['x=±3','Ende']]},{k:'w',id:'eq-zwei-wege-klammer'}])
 wayStart('eq-zwei-wege-klammer')
 b=add('5x=10');b.fold10=true;last(b).reason='weil';state.ink.push({color:'#e3a92477',points:[[1,2],[3,4.5]]})
 state.blocks.push({id:uid(),kind:'graph',x:14,y:900,expr:graphTerm8('x^2-2')},{id:uid(),kind:'image',x:14,y:1200,src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='})
 state.custom=[{title:'Eigene',grade:'7',start:'2x+1=5',goal:'x=2',help:'Tipp',allowed:['sub','div']}]
 state.records=[{topic:'Brüche',event:0}];state.explanations={1:'darum'}
 render();save()
 wayUpdate('eq-zwei-wege-klammer',x=>{x.solved=true;x.ways.push({kinds:['div'],lines:state.blocks[0].steps})})
 txtUpdate(txtTasks[0].id,x=>{x.marks=[0,1];x.step=2})
}
// Kennungen werden beim Laden neu vergeben, leere Verbindungslisten ergänzt (wie bei „Öffnen“)
const ohneIds=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='id'||k==='links10'&&!v.length?undefined:v))

// Lädt ein Fenster eine Sicherung, hört das andere sofort auf zu speichern
async function twoTabs(browser){
 const s=await session(browser,SIZES[0]),{page,context}=s
 await page.evaluate(()=>{state.title='Neu gesichert';save()})
 const file=await page.evaluate(()=>backupMake().text)
 await page.evaluate(()=>{state.title='Alt';save()})
 const two=await context.newPage(),errors=[];two.on('pageerror',e=>errors.push(e.message));await two.goto(url)
 const halt=two.getByText('In einem anderen Fenster wurde eine Sicherung geladen. Lade diese Seite neu, damit nichts überschrieben wird.')
 // normale Änderungen in zwei Fenstern wie bisher
 await two.evaluate(()=>{state.title='Alt';save()});await page.evaluate(()=>save());await page.waitForTimeout(200)
 assert.equal(await halt.count(),0)
 await s.menu();await s.load(file);await s.press('Alles ersetzen');await s.press('Jetzt ersetzen')
 await halt.waitFor()
 const stored=()=>page.evaluate(()=>[localStorage.getItem('termwerk-v1'),localStorage.getItem('termwerk-rechenwege-v1'),localStorage.getItem('termwerk-text-v1')])
 const loaded=await stored()
 await two.evaluate(()=>{state.title='Überschreiben';save();wayUpdate('eq-zwei-wege-klammer',x=>{x.found=true});txtUpdate(txtTasks[0].id,x=>{x.marks=[0]})})
 assert.deepEqual(await stored(),loaded)
 await two.keyboard.press('Escape');await two.keyboard.press('Escape');await two.waitForTimeout(300);assert(await halt.isVisible(),'bleibt stehen')
 if(process.env.SHOTS)for(const [n,width,height] of [['1280',1280,800],['390',390,844],['320',320,568]]){await two.setViewportSize({width,height});await two.screenshot({path:path.join(process.env.SHOTS,'anderes-fenster-'+n+'.png')})}
 await two.getByRole('button',{name:'Neu laden'}).click();await two.waitForFunction(()=>typeof state!=='undefined'&&state.title==='Neu gesichert')
 assert.deepEqual(await stored(),loaded);assert.equal(await halt.count(),0)
 await two.evaluate(()=>{state.title='Geht wieder';save()});assert((await stored())[0].includes('Geht wieder'))
 // Zurücknehmen warnt das andere Fenster genauso; ein frisches Fenster ist nie betroffen
 await s.press('Rückgängig machen');await s.press('Jetzt zurückholen');await halt.waitFor()
 const three=await context.newPage();await three.goto(url);await three.evaluate(()=>{state.title='Frisch';save()})
 assert.equal(await three.getByRole('button',{name:'Neu laden'}).count(),0);assert((await stored())[0].includes('Frisch'))
 assert.deepEqual([...s.errors,...errors],[]);await context.close()
}
// „Datei → Öffnen“ prüft so streng wie „Sicherung laden“
async function openStrict(browser){
 const s=await session(browser,SIZES[0]),{page}=s
 const good=await page.evaluate(()=>JSON.stringify(state))
 const open=async body=>{const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.evaluate(()=>importBoard())]);await chooser.setFiles({name:'Termwerk-Blatt.json',mimeType:'application/json',buffer:Buffer.from(body)});await page.waitForTimeout(200)}
 for(const change of [x=>x.blocks[0].steps[0].e.l={t:'n',n:'<img src=x onerror="window.boese=1">',d:1},x=>x.ink=[{color:'rot"',points:[]}],x=>x.blocks[0].x='1']){
  const x=JSON.parse(good);change(x);s.dialogs.length=0
  await open(JSON.stringify(x));assert.deepEqual(s.dialogs,[],'keine Rückfrage');assert.equal(await page.evaluate(()=>JSON.stringify(state)),good)
  assert((await page.locator('#toast').textContent()).includes('Nichts wurde geändert'))
 }
 const x=JSON.parse(good);x.settings.zoom='"><img src=x onerror="window.boese=1">';x.title='Geöffnet'
 await open(JSON.stringify(x));await page.waitForFunction(()=>state.title==='Geöffnet')
 assert.equal(await page.evaluate(()=>state.settings.zoom),1);assert.equal(await page.evaluate(()=>window.boese),undefined)
 assert.deepEqual(s.errors,[]);await s.context.close()
}

// Kleine Punkte: gesetzte Formeln, passende Sätze, Umzug, Fokus
async function details(browser){
 const s=await session(browser,SIZES[1]),{page}=s
 const link=items=>url+'#t1='+Buffer.from(JSON.stringify({v:1,i:items})).toString('base64url')
 // Umzug: auf dem unveränderten Startblatt ist „Alles ersetzen“ hervorgehoben
 const file=await page.evaluate(()=>backupMake().text),primary=()=>page.locator('.backup-preview button.primary').allTextContents()
 await s.menu();assert((await page.locator('.backup-page').textContent()).includes('Wähle beim Umzug „Alles ersetzen“'))
 await s.load(file);assert.deepEqual(await primary(),['Alles ersetzen'])
 // … aber nicht, wenn schon eine Textaufgabe begonnen oder ein Rechenweg gefunden ist
 for(const [key,begin] of [['termwerk-text-v1',()=>txtUpdate(txtTasks[0].id,x=>{x.marks=[0]})],['termwerk-rechenwege-v1',()=>wayUpdate('eq-zwei-wege-klammer',x=>{x.solved=true})]]){
  await page.evaluate(begin);await s.load(file);assert.deepEqual(await primary(),['Fortschritt ergänzen'],key)
  await page.evaluate(k=>localStorage.removeItem(k),key)
 }
 await page.evaluate(()=>{both(state.blocks[0],'sub',N(1));go('app')})
 await s.load(file);assert.deepEqual(await primary(),['Fortschritt ergänzen'])
 // Link bei offener App: Fokus auf die Überschrift; Begründungen sind gesetzt
 await page.evaluate(h=>{location.hash=h},link([{k:'r',t:'Weg',l:[['x^2=6',''],['x=±sqrt(6)','sqrt(6) ziehen: x^2']]}]).split('#')[1])
 await page.getByRole('heading',{name:'Aufgaben für dich'}).waitFor()
 assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Aufgaben für dich')
 const card=await page.locator('.share-card').textContent()
 assert(card.includes('√(6) ziehen: x²'),card);assert(!/sqrt|\^/.test(card),card)
 // Ziel einer Aufgabe gesetzt
 const hint=await page.evaluate(()=>{const b=mathblock('x^2-9=0');b.assignment={title:'Z',goal:'x^2=9',help:'h',allowed:[]};state.blocks=[b];go('board');return [...document.querySelectorAll('.block .hint')].map(e=>e.textContent).join()})
 assert(hint.includes('Ziel x²=9'),hint)
 // Der Satz im Teilen-Fenster passt zum Inhalt
 const said=async items=>{await page.evaluate(i=>shareOpen(i),items);const t=await page.locator('#modal p').first().textContent();await page.evaluate(()=>closeModal());return t}
 const own={k:'a',t:'T',p:'',s:['2x=4'],h:''},way={k:'w',id:'eq-zwei-wege-klammer'},text={k:'x',id:await page.evaluate(()=>txtTasks[0].id)}
 assert.equal(await said([own]),'Der Code enthält die Aufgabe selbst. Es wird nichts hochgeladen.')
 assert.equal(await said([{k:'r',l:[['x=1','']]}]),'Der Code enthält die Aufgabe selbst. Es wird nichts hochgeladen.')
 for(const item of [way,text,await page.evaluate(()=>shareBankItem(bankItems[0]))])
  assert.equal(await said([item]),'Der Code verweist auf Aufgaben, die in Termwerk enthalten sind. Es wird nichts hochgeladen.',item.k)
 assert.equal(await said([own,way]),'Der Code enthält eigene Aufgaben und Wege selbst und verweist für die übrigen auf Aufgaben, die in Termwerk enthalten sind. Es wird nichts hochgeladen.')
 assert.deepEqual(s.errors,[]);await s.context.close()
}
async function main(){
 const browser=await chromium.launch()
 try{
  // Am Rechner: speichern, laden, ergänzen, ersetzen, zurücknehmen
  let s=await session(browser,SIZES[0]),{page,tap}=s
  await page.evaluate(rich)
  assert(await page.evaluate(()=>state.blocks.length)>8)
  const before=await page.evaluate(()=>JSON.parse(JSON.stringify(state)))
  await s.menu();await page.getByRole('heading',{name:'App und Sicherung'}).waitFor()
  assert((await page.locator('#pwaApp').textContent()).includes('https'),'file:// erklärt')
  assert((await page.locator('#pwaOffline').textContent()).startsWith('Offline bereit'))
  await s.fits('Seite');await s.shot('app')
  const [download]=await Promise.all([page.waitForEvent('download'),s.press('Sicherung speichern')])
  assert.match(download.suggestedFilename(),/^Termwerk-Sicherung-\d{4}-\d\d-\d\d\.json$/)
  const file=fs.readFileSync(await download.path(),'utf8'),data=JSON.parse(file)
  assert.equal(data.blatt.blocks.length,before.blocks.length)

  // Fehlerhafte Datei ändert nichts
  const disk=()=>page.evaluate(()=>JSON.stringify(localStorage))
  const was=await disk()
  await s.load(file.slice(0,500));assert((await s.said()).includes('Nichts wurde geändert'));assert.equal(await disk(),was)
  assert.equal(await page.locator('#backupPreview').textContent(),'')

  // Anderes Gerät: Vorschau, dann ergänzen
  await page.evaluate(()=>{state.blocks=[mathblock('x+7=9')];state.title='Anderes';state.custom=[];state.records=[];state.ink=[];save();localStorage.removeItem('termwerk-rechenwege-v1');localStorage.removeItem('termwerk-text-v1')})
  await s.load(file)
  const preview=await page.locator('#backupPreview').textContent()
  assert.match(preview,/Sicherung vom \d\d\.\d\d\.\d{4}/);assert(preview.includes('Rechnungen'));assert(preview.includes('1 gelöste Aufgabe'))
  assert(preview.includes('Dazu kommt, was in der Datei weiter ist'));assert(!preview.includes('gilt der Stand aus der Datei'),'ein Satz genügt')
  await s.fits('Vorschau');await s.shot('vorschau')
  const other=await disk()
  await s.press('Fortschritt ergänzen')
  // zurücknehmen, mit dem eigenen Fenster statt der Abfrage des Browsers
  s.dialogs.length=0;await s.press('Rückgängig machen');await s.shot('zurueck')
  await s.press('Jetzt zurückholen');assert.deepEqual(s.dialogs,[])
  const strip=o=>{const x=JSON.parse(o);delete x['termwerk-sicherung-geladen'];return x}
  assert.deepEqual(strip(await disk()),strip(other));assert.equal(await page.evaluate(()=>state.custom.length),0)
  await s.load(file);await s.press('Fortschritt ergänzen')
  assert.deepEqual(await page.evaluate(()=>[state.title,state.blocks.length,state.custom.length,state.records.length,wayEntry('eq-zwei-wege-klammer').solved,txtEntry(txtTasks[0].id).step]),['Anderes',1,1,1,true,2])
  assert((await s.said()).includes('ergänzt'))

  // Alles ersetzen mit Rückfrage; danach ist genau der gesicherte Stand da
  await s.load(file);await s.press('Alles ersetzen')
  assert.equal(await page.evaluate(()=>state.title),'Anderes','erst die Rückfrage')
  await s.shot('rueckfrage');await s.press('Jetzt ersetzen')
  const now=ohneIds(await page.evaluate(()=>state)),want=ohneIds({...data.blatt,custom:data.eigeneAufgaben,records:data.lernspuren})
  for(const k of new Set([...Object.keys(now),...Object.keys(want)]))if(k!=='blocks')assert.deepEqual(now[k],want[k],k)
  assert.equal(now.blocks.length,want.blocks.length);now.blocks.forEach((b,i)=>assert.deepEqual(b,want.blocks[i],'Block '+i+' '+b.kind))
  await s.press('Zum Blatt');assert.equal(await page.locator('.board .block').count(),before.blocks.length)
  assert.deepEqual(ohneIds((await page.evaluate(()=>state)).blocks.map(b=>b.steps?.map(t=>t.e))),ohneIds(before.blocks.map(b=>b.steps?.map(t=>t.e))))
  // Nach Neuladen derselbe Stand, nichts Altes dazwischen
  await s.menu();await s.press('Rückgängig machen');await s.press('Jetzt zurückholen')
  assert.equal(await page.evaluate(()=>state.title),'Anderes');assert.equal(await page.evaluate(()=>state.blocks.length),1)
  await s.load(file);await s.press('Alles ersetzen');await s.press('Jetzt ersetzen');await page.reload()
  assert.equal(await page.evaluate(()=>state.title),'Mein Blatt')

  // Voller Speicher: Stand bleibt, Meldung
  await s.menu()
  await page.evaluate(()=>{state.blocks=[mathblock('x=1')];state.title='Klein';save();const set=Storage.prototype.setItem;window.zurueck=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(k,v){if(k==='termwerk-text-v1'&&v.length>2)throw new DOMException('voll','QuotaExceededError');set.call(this,k,v)};localStorage.removeItem('termwerk-text-v1')})
  const small=await disk()
  await s.load(file);await s.press('Alles ersetzen');await s.press('Jetzt ersetzen')
  assert((await s.said()).includes('Speicher'));assert.equal(await disk(),small);assert.equal(await page.evaluate(()=>state.title),'Klein')
  await page.evaluate(()=>zurueck())

  // Alte Blatt-Datei aus „Speichern“; Sicherung über „Öffnen“
  s.dialogs.length=0
  await s.load(JSON.stringify({...before,title:'Alte Datei'}),'Termwerk-Blatt.json')
  await page.waitForFunction(()=>state.title==='Alte Datei'&&view==='board');assert.equal(s.dialogs.length,1)
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.evaluate(()=>importBoard())]);await chooser.setFiles({name:'s.json',mimeType:'application/json',buffer:Buffer.from(file)})
  await page.getByRole('button',{name:'Fortschritt ergänzen'}).waitFor()

  // Installieren, wenn der Browser es anbietet
  await page.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.gefragt=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)})
  await s.press('Installieren');assert.equal(await page.evaluate(()=>window.gefragt),1)
  assert.equal(await page.getByRole('button',{name:'Installieren'}).count(),0)
  assert.deepEqual(s.errors,[]);await s.context.close()

  // Handy und iPad: Teilen-Dialog mit Datei; schmale Ansichten
  for(const size of SIZES.slice(1)){
   s=await session(browser,size,()=>{navigator.canShare=d=>!!d.files;navigator.share=async d=>{window.geteilt={name:d.files[0].name,text:await d.files[0].text()}};navigator.storage.persist=async()=>{window.persist=1;return true}})
   await s.menu();await s.press('Sicherung speichern')
   await s.page.waitForFunction(()=>window.geteilt)
   assert.match(await s.page.evaluate(()=>geteilt.name),/^Termwerk-Sicherung-/);assert.equal(await s.page.evaluate(()=>window.persist),1)
   assert((await s.page.locator('#pwaApp').textContent()).includes('https'))
   await s.fits('Seite');await s.shot('app')
   await s.load(await s.page.evaluate(()=>geteilt.text));await s.fits('Vorschau');await s.shot('vorschau')
   await s.press('Alles ersetzen');await s.fits('Rückfrage');await s.press('Jetzt ersetzen');await s.fits('Ersetzt');await s.shot('ersetzt')
   assert.deepEqual(s.errors,[],size.name);await s.context.close()
  }
  await twoTabs(browser);await openStrict(browser);await details(browser)
 }finally{await browser.close()}
}
main().then(()=>console.log('sicherung (Browser): PASS'),e=>{console.error(e);process.exit(1)})
