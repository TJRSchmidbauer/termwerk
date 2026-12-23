// Teilen per QR-Code und Link im echten Browser. Braucht Playwright: node tests/browser/teilen.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{name:'1280',width:1280,height:800},{name:'390',width:390,height:844,touch:true},{name:'320',width:320,height:568}]
const EVIL="Äpfel 3 € x² 🎉 ');alert(1);//<img src=x onerror=alert(2)>"
const link=list=>'#t1='+Buffer.from(JSON.stringify({v:1,i:list})).toString('base64url')
const INBOX=link([
 {k:'a',t:EVIL,p:EVIL,s:['2x-3=±√(16)/2'],h:EVIL},
 {k:'a',t:'Mit Ziel',p:'',s:['3x+1=7'],h:'Erst minus.',g:'x=2',o:['sub','div','reduce']},
 {k:'w',id:'eq-zwei-wege-klammer'},
 {k:'r',t:'Weg ü',l:[['-2x≤-3/4',''],['-2x/(-2)≥-3/4/(-2)',''],['x≥3/8',EVIL]]},
 {k:'x',id:'gibt-es-nicht'},
])

async function session(browser,size,hash='',init){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch,permissions:['clipboard-read','clipboard-write']})
 context.setDefaultTimeout(8000)
 if(init)await context.addInitScript(init)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>{errors.push('Dialog: '+d.message());d.dismiss()})
 await page.goto(url+hash)
 const tap=l=>{l=typeof l==='string'?page.locator(l):l;return size.touch?l.tap():l.click()}
 const s={page,context,errors,tap,size}
 s.press=name=>tap(page.getByRole('button',{name,exact:true}).filter({visible:true}).first())
 s.menu=async(group,item)=>{await s.press('Lernen');await tap(page.locator('#pop6').getByRole('button',{name:group,exact:true}));await tap(page.locator('#pop6').getByRole('button',{name:item,exact:true}))}
 s.shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.name+'.png')})}
 s.blocks=()=>page.evaluate(()=>state.blocks.map(b=>b.kind==='math'?estr(b.steps.at(-1).e):b.kind))
 // kein waagrechtes Scrollen, Knöpfe ab 44 px
 s.fits=async what=>{
  const bad=await page.evaluate(()=>[document.documentElement,document.querySelector('#modal[open]'),document.querySelector('.share-page'),document.querySelector('#shareBig')].filter(e=>e&&e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.scrollWidth+'>'+e.clientWidth)
   .concat([...document.querySelectorAll('.share-btn,.share-page button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent)))
  assert.deepEqual(bad,[],size.name+' '+what)
 }
 // Fenster mit Code: Satz, Link, Kopieren, groß anzeigen, Esc
 s.window=async(shot)=>{
  const modal=page.locator('#modal[open]')
  await modal.locator('.share-code svg').waitFor()
  assert((await modal.textContent()).includes('Der Code enthält die Aufgabe selbst. Es wird nichts hochgeladen.'))
  const value=await modal.getByRole('textbox',{name:'Link'}).inputValue()
  assert(value.startsWith('https://tjrschmidbauer.github.io/Termwerkstatt/#t1='),value)
  await s.fits('Fenster');await s.shot(shot+'-fenster')
  await tap(modal.getByRole('button',{name:'Link kopieren'}))
  await page.waitForFunction(()=>document.querySelector('#shareSaid').textContent==='Link kopiert.')
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),value)
  await tap(modal.getByRole('button',{name:'Groß anzeigen'}))
  const big=await page.locator('#shareBig[open] svg').boundingBox()
  assert(big.width>=Math.min(size.width,size.height-60)-2&&Math.abs(big.width-big.height)<2,'groß '+big.width)
  await s.fits('groß');await s.shot(shot+'-gross')
  await page.keyboard.press('Escape')
  await page.locator('#shareBig').waitFor({state:'detached'})
  assert(await modal.isVisible(),'Fenster bleibt offen')
  return page.evaluate(v=>shareDecode(v),value)
 }
 s.close=async()=>{await page.keyboard.press('Escape');await page.locator('#modal[open]').waitFor({state:'detached'})}
 return s
}

async function sending(browser,size){
 const s=await session(browser,size),{page,tap}=s
 // eigene Aufgabe
 await s.menu('Unterricht','Lehrkraft')
 await page.locator('#maker input[name="0"]').fill(EVIL)
 await tap(page.getByRole('button',{name:'Aufgabe speichern'}))
 const own=page.getByRole('button',{name:'Als QR-Code teilen'}).filter({visible:true}).first()
 await own.scrollIntoViewIfNeeded();await s.shot('lehrkraft')
 await tap(own)
 assert.deepEqual(await s.window('eigene'),[{k:'a',t:EVIL,p:'',s:['2x+1=5'],h:'Welche Gegenoperation hebt die Addition auf?',g:'x=2',o:['add','sub','mul','div','reduce']}])
 await s.close()
 // Rechenwege-Karte
 await s.menu('Üben','Rechenwege')
 const way=page.locator('.way-card').first().getByRole('button',{name:'Als QR-Code teilen'})
 await way.scrollIntoViewIfNeeded();await s.fits('Rechenwege');await s.shot('rechenwege-karte')
 await tap(way)
 assert.equal((await s.window('weg-aufgabe'))[0].k,'w')
 await s.close()
 // Aufgabensammlung
 await s.menu('Üben','Aufgaben')
 const bank=page.locator('.bank-task').first().getByRole('button',{name:'Als QR-Code teilen'})
 await bank.scrollIntoViewIfNeeded();await s.shot('aufgaben-karte')
 await tap(bank)
 assert.deepEqual(Object.keys((await s.window('sammlung'))[0]),['k','n','f'])
 await s.close()
 // Arbeitsblatt: ganze Zusammenstellung, sonst verständliche Meldung
 await s.menu('Unterricht','Arbeitsblatt')
 for(const count of [6,30]){
  await page.locator('#count5').fill(String(count));await s.press('Zusammenstellen')
  await tap(page.locator('#sheet5 .inline').getByRole('button',{name:'Als QR-Code teilen'}))
  const sent=await s.window('blatt'+count)
  assert.equal(sent.length,count);assert(sent.every(q=>q.k==='b'))
  await s.close()
 }
 await page.evaluate(()=>shareOpen([{k:'a',t:'T'.repeat(400),p:'',s:['x=1'],h:'H'.repeat(400)}])) // in den Link, nicht in den Code
 assert.match(await page.locator('#modal[open]').textContent(),/Für einen QR-Code ist das zu viel/)
 assert.equal(await page.locator('#modal .share-code').count(),0)
 await s.fits('zu lang für QR');await s.shot('zu-lang');await s.close()
 // Zeilenmenü
 await s.press('Zum Blatt')
 await tap(page.locator('.block .current .stepmenu'))
 await s.shot('zeilenmenue')
 await s.press('Rechenweg als QR-Code zeigen')
 assert.deepEqual(await s.window('rechenweg'),[{k:'r',l:[['2·x + 1 = 5','']]}])
 await s.close()
 assert.deepEqual(s.errors,[],size.name)
 await s.context.close()
}

async function receiving(browser,size){
 const s=await session(browser,size,INBOX),{page,tap}=s
 await page.getByRole('heading',{name:'Aufgaben für dich'}).waitFor()
 assert.equal(await page.evaluate(()=>location.hash),'')
 assert.equal(await page.locator('.share-card').count(),5)
 assert.equal(await page.locator('.share-card h3').first().textContent(),EVIL)
 assert.equal(await page.locator('.share-page img').count(),0)
 assert((await page.locator('.share-card').last().textContent()).includes('Diese Aufgabe kennt deine Fassung noch nicht.'))
 assert.deepEqual(await s.blocks(),['2·x + 1 = 5'],'nichts ohne Antippen')
 await s.fits('Empfang');await s.shot('empfang')
 await s.press('Alle auf das Blatt')
 const all=await s.blocks()
 assert.deepEqual(all.slice(0,4),['2·x + 1 = 5','note','2·x - 3 = ±sqrt(16)/2','3·x + 1 = 7'])
 assert.equal(all.length,6);assert.equal(all[5],'x ≥ 3/8')
 assert.deepEqual(await page.evaluate(()=>state.blocks.map(b=>b.assignment?.way??b.assignment?.goal??'')),['','','','x=2','eq-zwei-wege-klammer',''])
 assert.equal(await page.locator('.block img').count(),0)
 assert.equal(await page.locator('.share-box').count(),2)
 assert.match(await page.locator('.block').nth(5).locator('.row9').first().textContent(),/: \(−2\)/,'Befehl sichtbar')
 // nichts überlappt
 assert.equal(await page.evaluate(()=>{const r=[...document.querySelectorAll('.board .block')].map(e=>({x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight}));return r.some((a,i)=>r.slice(i+1).some(b=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y))}),false)
 await s.shot('blatt-empfangen')
 await s.press('Rückgängig')
 assert.deepEqual(await s.blocks(),['2·x + 1 = 5'])
 await s.press('Wiederholen')
 // Neu laden verdoppelt nichts
 await page.reload()
 assert.equal((await s.blocks()).length,6)
 assert.equal(await page.locator('.share-page').count(),0)
 // derselbe Link noch einmal in der offenen Seite
 await page.evaluate(h=>{location.hash=h},INBOX)
 await page.locator('.share-page').waitFor()
 assert.equal(await page.evaluate(()=>location.hash),'')
 assert.equal((await s.blocks()).length,6)
 await tap(page.locator('.share-card').nth(1).getByRole('button',{name:'Auf dem Blatt rechnen'}))
 assert.equal((await s.blocks()).length,7)
 // Einfügen: abgeschnitten, neuer, richtig
 await s.menu('Unterricht','Aufgabe öffnen')
 assert((await page.locator('.share-paste').textContent()).includes('Kamera-App'))
 const paste=async text=>{await page.locator('#sharePaste').fill(text);await page.locator('#sharePaste').press('Enter')}
 await paste(INBOX.slice(0,90))
 assert.match(await page.getByRole('alert').textContent(),/unvollständig/)
 assert.equal(await page.locator('.share-card').count(),0)
 await s.fits('Fehler');await s.shot('empfang-fehler')
 await paste('#t9=abc')
 assert.match(await page.getByRole('alert').textContent(),/neueren Fassung/)
 await paste('https://tjrschmidbauer.github.io/Termwerkstatt/'+link([{k:'w',id:'quad-fehler-wurzel-gliedweise'}]))
 assert.equal(await page.getByRole('alert').count(),0)
 await tap(page.locator('.share-card').getByRole('button',{name:'Rechnung prüfen'}))
 await page.locator('#modal[open] .way-pick').first().waitFor()
 await s.close()
 assert.equal((await s.blocks()).length,7)
 assert.deepEqual(s.errors,[],size.name)
 await s.context.close()
}

// Sammlungsaufgaben erscheinen als Aufgabenkarte: prüfen, Hinweise, Ausdruck wie dort verborgen
async function collection(browser,size){
 const probe=await session(browser,size)
 const hash=await probe.page.evaluate(()=>{
  const pick=[bankItems[0],bankItems.find(q=>q.topic==='percent'&&q.check),bankItems.find(q=>q.topic==='eq'&&q.afb===1)].map(shareBankItem)
  pick[2]={...pick[2],n:pick[2].n+1} // Nummer verschoben: der Prüfwert findet die Aufgabe
  return shareEncode([...pick,{k:'b',n:3,f:'zzzzz'},pick[0]])
 })
 await probe.context.close()
 const s=await session(browser,size,hash),{page,tap}=s
 const cards=page.locator('.share-card')
 await cards.first().waitFor()
 assert.equal(await cards.count(),4,'doppelte Aufgabe nur einmal')
 assert.equal(await page.locator('.share-page .bank-task').count(),3)
 assert((await cards.nth(3).textContent()).includes('Diese Aufgabe kennt deine Fassung nicht.'))
 assert.equal(await cards.nth(1).locator('.formula').count(),0,'Ansatz bleibt verborgen')
 assert.equal(await cards.nth(0).locator('.formula').count(),1)
 assert.equal(await page.getByRole('button',{name:'Auf Arbeitsfläche öffnen'}).count(),0)
 await cards.nth(2).locator('input').fill(await page.evaluate(()=>String(bankItems.find(q=>q.topic==='eq'&&q.afb===1).check[1])))
 await tap(cards.nth(2).getByRole('button',{name:'Prüfen'}))
 assert.equal(await cards.nth(2).locator('.bank-response').getAttribute('data-result'),'right')
 await tap(cards.nth(1).locator('summary').first())
 await s.fits('Sammlung im Empfang');await s.shot('empfang-sammlung')
 const check=await cards.nth(2).getByRole('button',{name:'Prüfen'}).boundingBox()
 assert(check.height<60&&check.width>check.height,'Prüfen bleibt in einer Zeile: '+check.width+'x'+check.height)
 assert.deepEqual(await s.blocks(),['2·x + 1 = 5'])
 await tap(cards.nth(2).getByRole('button',{name:'Auf dem Blatt rechnen'}))
 assert.deepEqual((await s.blocks()).slice(0,2),['2·x + 1 = 5','note']);assert.equal((await s.blocks()).length,3)
 await s.press('Rückgängig')
 await s.menu('Unterricht','Aufgabe öffnen')
 await s.press('Alle auf das Blatt')
 assert.equal((await s.blocks()).length,7)
 assert.equal(await page.locator('#toast').filter({hasText:'Nicht alles'}).count(),0)
 assert.deepEqual(s.errors,[],size.name)
 await s.context.close()
}

async function locked(browser){
 // Speicher gesperrt: Link öffnen und rechnen geht trotzdem
 const s=await session(browser,SIZES[0],link([{k:'a',t:'T',p:'',s:['x+1=2'],h:''}]),()=>{for(const k of ['getItem','setItem'])Storage.prototype[k]=()=>{throw Error('gesperrt')};navigator.share=async d=>{window.shared=d}})
 await s.press('Auf dem Blatt rechnen')
 assert.equal((await s.blocks()).at(-1),'x + 1 = 2')
 assert.deepEqual(s.errors,[])
 await s.context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 try{
  // Die Zwischenablage gilt für den ganzen Browser: beim Senden eine Größe nach der anderen
  await Promise.all([(async()=>{for(const size of SIZES)await sending(browser,size)})(),...SIZES.map(size=>receiving(browser,size)),...SIZES.map(size=>collection(browser,size)),locked(browser)])
  console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
