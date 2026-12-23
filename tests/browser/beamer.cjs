// Beamer-Ansicht im echten Browser. Braucht Playwright: node tests/browser/beamer.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const SIZES=[{width:1920,height:1080},{width:1280,height:720},{width:1280,height:800},{width:390,height:844,touch:true},{width:320,height:568}]
// lange Wege mit Brüchen, alle mit derselben Startzeile, verschieden lang
const START='(2x-1)/3+(x+4)/2=(5x+7)/6+3'
const WAYS=[
 [START,'6*((2x-1)/3+(x+4)/2)=6*((5x+7)/6+3)','2(2x-1)+3(x+4)=5x+7+18','4x-2+3x+12=5x+25','7x+10=5x+25','2x+10=25','2x=15','x=15/2'],
 [START,'(4x-2)/6+(3x+12)/6=(5x+7)/6+18/6','(7x+10)/6=(5x+25)/6','7x+10=5x+25','2x=15','x=15/2'],
 [START,'2x/3-1/3+x/2+2=5x/6+7/6+3','7x/6+5/3=5x/6+25/6','x/3+5/3=25/6','x/3=5/2','x=15/2'],
 [START,'(2x-1)/3+(x+4)/2-(5x+7)/6=3','(2x+3)/6=3','x=15/2'],
]
const fill=ways=>{state.blocks=ways.map((lines,i)=>{const b=mathblock(lines[0],14,18+i*400);for(const s of lines.slice(1))b.steps.push({e:safe(parse(s)),why:'Beide Seiten geschickt umgeformt'});return b});render();save()}

async function session(browser,size){
 const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch})
 context.setDefaultTimeout(8000)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>{errors.push('Dialog: '+d.message());d.dismiss()})
 await page.goto(url)
 const tap=l=>size.touch?l.tap():l.click()
 const s={page,context,errors,tap,size,beam:page.locator('#beam[open]')}
 s.press=name=>tap(page.getByRole('button',{name,exact:true}).filter({visible:true}).first())
 s.menu=async(menu,group,item)=>{await s.press(menu);await tap(page.locator('#pop6').getByRole('button',{name:group,exact:true}));await tap(page.locator('#pop6').getByRole('button',{name:item,exact:true}))}
 s.in=name=>tap(s.beam.getByRole('button',{name,exact:true}).first())
 s.shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.width+'x'+size.height+'.png')})}
 s.shown=()=>page.evaluate(()=>[...document.querySelectorAll('#beam .beam-col')].map(c=>c.querySelectorAll('.beam-line').length))
 s.font=()=>page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#beam .beam-line .formula')).fontSize))
 // kein waagrechtes Scrollen, Knöpfe ab 44 px
 s.fits=async what=>{
  const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#beam,#beam .beam-scroll,#beam .beam-stage,#beam .beam-lines')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.scrollWidth+'>'+e.clientWidth)
   .concat([...document.querySelectorAll('#beam button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>'klein: '+e.textContent)))
  assert.deepEqual(bad,[],size.width+' '+what)
 }
 s.noScroll=async what=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#beam,#beam .beam-scroll,#beam .beam-stage,#beam .beam-lines')].filter(e=>getComputedStyle(e).display!=='contents').filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.className+' '+e.scrollHeight+'>'+e.clientHeight)),[],size.width+'x'+size.height+' '+what+' '+await s.font())
 // Regel: entweder passt alles ohne Scrollen, oder die Schrift steht beim Mindestmaß
 s.rule=async what=>{const px=await s.font();if(px>24&&size.width>=700)await s.noScroll(what);return px}
 s.pick=async n=>{const boxes=s.beam.getByRole('checkbox');for(let i=0;i<n;i++)await tap(boxes.nth(i));await s.in('Anzeigen')}
 return s
}

async function show(browser,size){
 const s=await session(browser,size),{page,tap,beam}=s,wide=size.width>=700
 await page.evaluate(fill,WAYS)
 const before=await page.evaluate(()=>[JSON.stringify(state),localStorage.getItem('termwerk-v1'),view,document.querySelector('.viewport').scrollTop])
 await s.menu('Lernen','Unterricht','Beamer')
 assert.equal(await page.locator('#pop6').count(),0)
 assert.equal(await beam.getByRole('checkbox').count(),4)
 await s.fits('Auswahl');await s.shot('auswahl')
 // zwei Wege
 await s.pick(2)
 assert.deepEqual(await s.shown(),[0,0],'nur die gemeinsame Startzeile')
 assert.equal(await beam.locator('.beam-common .beam-line').count(),1)
 assert.equal(await beam.locator('.bar9').count(),0,'kein Befehl verrät den nächsten Schritt')
 // Begründungen sind beim Öffnen ausgeblendet
 assert.equal(await beam.getByRole('button',{name:'Begründungen'}).getAttribute('aria-pressed'),'false')
 const full=await s.font();assert(full>=24,'Schrift '+full)
 await s.in('Alles zeigen')
 assert.deepEqual(await s.shown(),[7,5]);assert.equal(await s.font(),full,'Schrift bleibt beim Aufdecken gleich')
 await s.fits('2 Wege');await s.shot('zwei-wege')
 await s.rule('2 Wege');if(size.width>=1920)await s.noScroll('2 Wege')
 console.log(size.width+'x'+size.height+' 2 Wege: '+full+' px')
 // vier Wege
 await s.in('Auswahl')
 await tap(beam.getByRole('checkbox').nth(2));await tap(beam.getByRole('checkbox').nth(3));await s.in('Anzeigen')
 assert.equal(await beam.locator('.beam-col').count(),4)
 assert.deepEqual(await beam.getByRole('textbox').evaluateAll(l=>l.map(e=>e.value)),['Weg A','Weg B','Weg C','Weg D'])
 const boxes=await beam.locator('.beam-col').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width]}))
 if(wide)assert(boxes.every((b,i)=>!i||b[0]>boxes[i-1][0]&&Math.abs(b[1]-boxes[0][1])<2),'nebeneinander')
 else assert(boxes.every((b,i)=>!i||b[1]>boxes[i-1][1]&&Math.abs(b[0]-boxes[0][0])<2),'untereinander')
 // verdeckte Zeilen sind nicht lesbar
 assert.equal(await beam.locator('.beam-col .formula').count(),0)
 await s.in('Weiter');assert.deepEqual(await s.shown(),[1,1,1,1])
 await tap(beam.locator('.beam-col').nth(1).getByRole('button',{name:'Nächste Zeile'}));assert.deepEqual(await s.shown(),[1,2,1,1])
 await s.fits('teilweise');await s.shot('teilweise')
 await s.in('Zurück');assert.deepEqual(await s.shown(),[0,1,0,0])
 await page.keyboard.press('ArrowRight');assert.deepEqual(await s.shown(),[1,2,1,1])
 await page.keyboard.press('Space');assert.deepEqual(await s.shown(),[2,3,2,2],'Leertaste nach Klick deckt auf')
 await page.keyboard.press('ArrowLeft');assert.deepEqual(await s.shown(),[1,2,1,1])
 // Tastaturbedienung eines Knopfs: Leertaste drückt ihn
 await beam.getByRole('button',{name:'Alles verdecken'}).focus();await page.keyboard.press('Space')
 assert.deepEqual(await s.shown(),[0,0,0,0])
 // nach Klick oder Tippen auf einen Leistenknopf deckt die Leertaste auf
 for(const name of ['Alles verdecken','Begründungen','Begründungen','Zurück']){
  await s.in(name);await page.keyboard.press('Space')
  assert.deepEqual(await s.shown(),[1,1,1,1],name);await page.keyboard.press('ArrowLeft')
 }
 // per Tab erreicht, drückt die Leertaste den Knopf
 await beam.getByRole('button',{name:'Alles verdecken'}).focus();await page.keyboard.press('Tab')
 await page.keyboard.press('Space')
 assert.equal(await beam.getByRole('button',{name:'Begründungen'}).getAttribute('aria-pressed'),'true')
 assert.deepEqual(await s.shown(),[0,0,0,0]);await s.in('Begründungen')
 // Befehle gesetzt: echte Brüche statt Schrägstrich
 await s.in('Alles zeigen')
 const bars=await beam.locator('.bar9').allTextContents()
 assert(bars.length>5&&!bars.some(x=>x.includes('/')),bars.join(' '))
 assert(await beam.locator('.bar9 .frac').count()>0)
 await s.in('Alles verdecken')
 // Tasten im Textfeld bleiben Text
 const label=beam.getByRole('textbox').first()
 await label.fill('Erst');await label.press('Space');await label.pressSequentially('mal');await label.press('ArrowLeft')
 assert.equal(await label.inputValue(),'Erst mal');assert.deepEqual(await s.shown(),[0,0,0,0])
 await s.in('Alles zeigen')
 assert.deepEqual(await s.shown(),[7,5,5,3])
 const px=await s.font();assert(px>=24,'Schrift '+px)
 console.log(size.width+'x'+size.height+' 4 Wege: '+px+' px')
 await s.fits('4 Wege');await s.shot('vier-wege')
 await s.in('Begründungen')
 await s.shot('vier-wege-mit')
 // verborgener Inhalt wird angezeigt, in eigenen Streifen, die keine Zeile überdecken
 const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 const scrollTo=async part=>{await page.evaluate(part=>document.querySelectorAll('#beam,#beam .beam-scroll,#beam .beam-lines').forEach(e=>e.scrollTop=part*(e.scrollHeight-e.clientHeight)),part);await frame()}
 const look=()=>page.evaluate(()=>{
  const d=document.querySelector('#beam'),cols=[...d.querySelectorAll('.beam-col')]
  const marks=[...d.querySelectorAll('.beam-more')].filter(e=>e.getBoundingClientRect().height&&getComputedStyle(e).visibility==='visible')
  let covered=0
  for(const line of d.querySelectorAll('.beam-line,.beam-cmd')){
   const r=line.getBoundingClientRect();let top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom) // nur der sichtbare Teil
   for(let p=line.parentElement;p!==d;p=p.parentElement)if(getComputedStyle(p).overflowY!=='visible'&&getComputedStyle(p).display!=='contents'){const q=p.getBoundingClientRect();top=Math.max(top,q.top);bottom=Math.min(bottom,q.bottom)}
   for(const m of marks){const q=m.getBoundingClientRect(),h=Math.min(bottom,q.bottom)-Math.max(top,q.top),w=Math.min(r.right,q.right)-Math.max(r.left,q.left);if(h>.5&&w>.5)covered=Math.max(covered,Math.round(100*h/r.height))}
  }
  const flow=matchMedia('(max-width:699px),(max-height:500px)').matches
  const scrollers=flow?[d.querySelector('.beam-scroll')??d]:[...d.querySelectorAll('.beam-lines')]
  return {covered,marks:marks.map(e=>(e.closest('.beam-col')?cols.indexOf(e.closest('.beam-col')):'seite')+e.dataset.dir).sort(),
   hidden:scrollers.map((e,i)=>({name:flow?'seite':i,above:e.scrollTop>2,below:e.scrollHeight-e.clientHeight-e.scrollTop>2})),
   box:scrollers.map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.height)]}),font:d.style.getPropertyValue('--beam')}
 })
 const seen=[]
 for(const [part,name] of [[0,'anfang'],[.33,'33'],[.66,'66'],[1,'ende']]){
  await scrollTo(part)
  const now=await look();seen.push(now)
  if(size.width<1920)await s.shot('mehr-'+name)
 }
 assert.deepEqual(seen.map(x=>x.covered),[0,0,0,0],size.width+'x'+size.height+' Marke überdeckt Zeilen (% je Stelle)')
 for(const now of seen){
  assert.deepEqual(now.marks,now.hidden.flatMap(x=>[x.above&&x.name+'up',x.below&&x.name+'down'].filter(Boolean)).sort(),'Marken passen zum Verborgenen')
  assert.deepEqual(now.box,seen[0].box,'Spalte springt beim Scrollen nicht')
 }
 if(size.width<1920)assert(seen[0].marks.some(x=>x.endsWith('down'))&&seen[3].marks.some(x=>x.endsWith('up')))
 // neu gemessen bleibt alles gleich: keine Schleife zwischen Streifen und Schriftwahl
 await scrollTo(0)
 await page.evaluate(()=>{beamFit();beamFit()});await frame()
 assert.deepEqual(await look(),seen[0])
 // neu messen (Begründungen, Fenstergröße) hält die oberste sichtbare Zeile jeder Spalte bzw. Seite fest
 const tops=()=>page.evaluate(()=>{
  const d=document.querySelector('#beam'),cols=[...d.querySelectorAll('.beam-col')],flow=matchMedia('(max-width:699px),(max-height:500px)').matches
  return (flow?[d.querySelector('.beam-scroll')]:[...d.querySelectorAll('.beam-lines')]).map(box=>{
   const r=box.getBoundingClientRect(),top=r.top+(flow?d.querySelector('.beam-nav').offsetHeight:0)
   const rows=[...box.querySelectorAll('.beam-line,.beam-cmd')],id=e=>cols.indexOf(e.closest('.beam-col'))+':'+(e.dataset.line??'cmd')
   const first=rows.find(e=>e.getBoundingClientRect().bottom>top+4)
   return {first:first&&id(first),scrolled:box.scrollTop>0,end:box.scrollHeight-box.clientHeight-box.scrollTop<2,
    visible:rows.filter(e=>{const q=e.getBoundingClientRect();return q.bottom>top+4&&q.top<r.bottom}).map(id)}
  })
 })
 const keeps=async(what,change)=>{
  const was=await tops();await change();await frame()
  const now=await tops()
  was.forEach((x,i)=>{if(!x.scrolled)return
   if(now[i].end)assert(now[i].visible.includes(x.first),size.width+'x'+size.height+' '+what+': '+x.first+' nicht mehr zu sehen')
   else assert.equal(now[i].first,x.first,size.width+'x'+size.height+' '+what+', Bereich '+i)
  })
 }
 const why=()=>page.evaluate(()=>document.querySelector('#beam [data-beam=why]').click())
 const resize=(width,height)=>async()=>{await page.setViewportSize({width,height});await frame();await frame()}
 for(const part of [.4,.7]){
  await scrollTo(part)
  if(size.width<1920)assert((await tops()).some(x=>x.scrolled))
  await keeps('Fenster höher',resize(size.width,size.height+80))
  await keeps('Fenster zurück',resize(size.width,size.height))
  await keeps('Begründungen aus',why)
  await keeps('Begründungen an',why)
 }
 await scrollTo(0)
 // Aufdecken holt eine neue Zeile ins Bild, auch untereinander
 await s.in('Alles verdecken')
 for(let i=1;i<=7;i++){
  await page.keyboard.press('ArrowRight')
  assert(await page.evaluate(()=>[...document.querySelectorAll('#beam .beam-col')].some(c=>{const l=[...c.querySelectorAll('.beam-line')].at(-1);if(!l)return false;const r=l.getBoundingClientRect(),n=document.querySelector('#beam .beam-nav').getBoundingClientRect(),top=matchMedia('(max-width:699px)').matches?n.bottom:0;return r.bottom>top+20&&r.top<innerHeight-20})),'neue Zeile im Bild, Schritt '+i)
 }
 await s.in('Alles zeigen')
 await s.in('Begründungen')
 // am Handy: Zeilen nicht unnötig zerteilen, Weiter und Zurück bleiben erreichbar
 if(!wide){
  assert.equal(px,24,'untereinander nicht größer, wenn schon umgebrochen wird')
  await page.evaluate(()=>{document.querySelector('#beam .beam-scroll').scrollTop=1e5})
  const nav=await beam.getByRole('button',{name:'Weiter'}).boundingBox()
  assert(nav.y>=0&&nav.y+nav.height<=size.height,'Weiter sichtbar '+nav.y)
  await s.shot('unten')
  await page.evaluate(()=>{document.querySelector('#beam .beam-scroll').scrollTop=0})
 }
 await s.rule('4 Wege')
 // weiter Aufdecken bringt die neue Zeile ins Bild
 await s.in('Alles verdecken')
 for(let i=0;i<7;i++)await s.in('Weiter')
 if(wide)assert(await page.evaluate(()=>{const l=[...document.querySelector('#beam .beam-col').querySelectorAll('.beam-line')].at(-1).getBoundingClientRect();return l.top>=0&&l.bottom<=innerHeight+1}),'letzte Zeile sichtbar')
 // Zeile hervorheben: Rahmen
 const line=beam.locator('.beam-col').nth(1).locator('.beam-line').nth(2)
 await tap(line)
 assert.equal(await line.getAttribute('aria-pressed'),'true')
 assert.deepEqual(await line.evaluate(e=>[getComputedStyle(e).borderTopStyle,getComputedStyle(e).borderTopColor==='rgba(0, 0, 0, 0)']),['solid',false])
 await s.fits('hervorgehoben');await s.shot('hervorgehoben')
 await page.keyboard.press('ArrowLeft');assert.equal(await line.getAttribute('aria-pressed'),'true','bleibt beim Aufdecken')
 await tap(line);assert.equal(await line.getAttribute('aria-pressed'),'false')
 // Begründungen
 assert.equal(await beam.locator('.beam-why').count(),0)
 await s.in('Begründungen');assert(await beam.locator('.beam-why').count()>0)
 await s.in('Begründungen');assert.equal(await beam.locator('.beam-why').count(),0)
 // QR-Code der gemeinsamen Ausgangsaufgabe; Esc schließt nur ihn
 await s.in('QR-Code')
 await page.locator('#modal[open] .share-code svg').waitFor()
 const sent=await page.evaluate(v=>shareDecode(v),await page.locator('#shareUrl').inputValue())
 assert.equal(sent.length,1);assert.equal(sent[0].k,'a');assert.equal(sent[0].s.length,1)
 await s.shot('qr');await page.keyboard.press('Escape')
 await page.locator('#modal[open]').waitFor({state:'detached'});assert(await beam.isVisible())
 // Größte Schrift: einen Punkt mehr würde nicht mehr passen; kurze Wege passen groß auf eine Seite
 await s.press('Schließen');await page.locator('#beam').waitFor({state:'detached'})
 await page.evaluate(()=>beamOpen(state.blocks.slice(2,4).map(b=>b.id)))
 await s.in('Alles zeigen')
 if(wide){
  const px=await s.font()
  if(px>24){await s.noScroll('2 kurze Wege')
   assert(px>=128||await page.evaluate(v=>{const d=document.querySelector('#beam');d.style.setProperty('--beam',v+1+'px');const r=[...d.querySelectorAll('.beam-stage,.beam-lines')].some(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1);d.style.setProperty('--beam',v+'px');return r},px),'Schrift könnte größer sein: '+px)}
 }
 // Esc: Ansicht, Blatt, Einstellungen, Fokus
 await page.keyboard.press('Escape')
 await page.locator('#beam').waitFor({state:'detached'})
 assert.deepEqual(await page.evaluate(()=>[JSON.stringify(state),localStorage.getItem('termwerk-v1'),view,document.querySelector('.viewport').scrollTop]),before)
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Lernen')
 assert.deepEqual(s.errors,[],'Konsole')
 await s.context.close()
}

// Zugang über Datei, leeres Blatt, nur Notizen, verschiedene Startzeilen, Link, gespeicherte Wege
async function sources(browser,size){
 const s=await session(browser,size),{page,tap,beam}=s
 await page.evaluate(()=>{state.blocks=[{id:'n',kind:'note',x:14,y:18,text:'nur eine Notiz'}];render();save()})
 await s.menu('Datei','Ansicht','Beamer')
 assert.equal(await beam.getByRole('checkbox').count(),0)
 assert.match(await beam.textContent(),/noch keine Rechnung/)
 await s.in('Anzeigen');assert.match(await beam.textContent(),/Wähle mindestens einen Weg/)
 await s.fits('leer')
 await s.in('Schließen')
 await page.locator('#beam').waitFor({state:'detached'})
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Datei')
 // Link einfügen
 await s.menu('Datei','Ansicht','Beamer')
 const field=beam.getByRole('textbox',{name:'Link einfügen'})
 await field.fill('kein Link');await field.press('Enter');assert.match(await beam.textContent(),/kein Link aus Termwerk/)
 await field.fill(await page.evaluate(()=>shareLink([{k:'r',l:[['x=1','']]},{k:'r',l:[['2x=8',''],['x=4','Geteilt']]}])))
 await s.in('Hinzufügen')
 assert.equal(await beam.getByRole('checkbox',{checked:true}).count(),2)
 assert.match(await beam.textContent(),/2 Wege hinzugefügt und schon ausgewählt\./)
 await s.in('Anzeigen')
 // verschiedene Startzeilen: je Spalte, kein QR-Knopf; ein Weg mit nur einer Zeile wird gezeigt
 assert.equal(await beam.locator('.beam-common .beam-line').count(),0)
 assert.deepEqual(await s.shown(),[1,1])
 assert.equal(await beam.getByRole('button',{name:'QR-Code'}).count(),0)
 await s.in('Weiter');assert.deepEqual(await s.shown(),[1,2])
 await s.shot('link-verschieden')
 await page.keyboard.press('Escape');await page.locator('#beam').waitFor({state:'detached'})
 // gespeicherte Wege, höchstens vier; von einer anderen Ansicht aus
 await page.evaluate(()=>{const way=l=>({kinds:[],lines:l.map(x=>({e:parse(x),why:'Start'}))}),t=wayTask('eq-zwei-wege-klammer')
  wayUpdate(t.id,x=>{x.ways=[way(t.routes[0]),way(t.routes[1])]})
  state.blocks=[1,2,3].map(i=>mathblock('x='+i,14,i*200));render()})
 await s.menu('Lernen','Üben','Rechenwege')
 await s.menu('Lernen','Unterricht','Beamer')
 const boxes=beam.getByRole('checkbox')
 assert.equal(await boxes.count(),5)
 for(const i of [3,4,0,1,2])await tap(boxes.nth(i))
 assert.equal(await beam.getByRole('checkbox',{checked:true}).count(),4)
 assert.match(await beam.textContent(),/Höchstens 4 Wege/)
 await s.fits('Auswahl voll');await s.shot('auswahl-voll')
 await s.in('Anzeigen')
 assert.equal(await beam.locator('.beam-col').count(),4)
 await s.in('Alles zeigen');await s.shot('gespeichert')
 await page.keyboard.press('Escape');await page.locator('#beam').waitFor({state:'detached'})
 assert.equal(await page.evaluate(()=>view),'ways');assert(await page.locator('.way-page').isVisible())
 // ein Link mit Aufgabe: die Ausgangsaufgabe als Weg mit einer Zeile
 await page.evaluate(()=>beamOpen())
 await field.fill(await page.evaluate(()=>shareLink([{k:'w',id:'eq-zwei-wege-klammer'}])))
 await s.in('Hinzufügen')
 assert.match(await beam.textContent(),/1 Weg hinzugefügt und schon ausgewählt\./)
 await s.in('Anzeigen');assert.equal(await beam.locator('.beam-common .beam-line').count(),1)
 await s.in('Schließen')
 // zwei gespeicherte Wege: QR teilt die Rechenwege-Aufgabe
 await page.evaluate(()=>beamOpen())
 await tap(beam.getByRole('checkbox').nth(3));await tap(beam.getByRole('checkbox').nth(4));await s.in('Anzeigen')
 await s.in('QR-Code')
 assert.deepEqual(await page.evaluate(v=>shareDecode(v),await page.locator('#shareUrl').inputValue()),[{k:'w',id:'eq-zwei-wege-klammer'}])
 await page.keyboard.press('Escape');await page.locator('#modal[open]').waitFor({state:'detached'})
 // ein neuer Link beendet den Beamer
 await page.evaluate(()=>{location.hash=shareEncode([{k:'r',l:[['x=1','']]}])})
 await page.locator('.share-page').waitFor();assert.equal(await page.locator('#beam').count(),0)
 // mit Blatt-IDs geht es direkt los
 await page.evaluate(()=>{go('board');beamOpen([state.blocks[0].id,'gibt-es-nicht'])})
 assert.equal(await beam.locator('.beam-col').count(),1)
 await s.in('Schließen')
 // Vollbild nur, wenn vorhanden
 await page.evaluate(()=>{window.asked=0;document.documentElement.requestFullscreen=()=>{window.asked++;return Promise.resolve()}})
 await page.evaluate(()=>beamOpen([state.blocks[0].id]))
 await s.in('Vollbild');assert.equal(await page.evaluate(()=>window.asked),1)
 await s.in('Schließen')
 await page.evaluate(()=>{document.documentElement.requestFullscreen=undefined;beamOpen([state.blocks[0].id])})
 assert.equal(await beam.getByRole('button',{name:'Vollbild'}).count(),0)
 assert.deepEqual(s.errors,[],'Konsole')
 await s.context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 try{
  await Promise.all(SIZES.map(size=>show(browser,size)))
  await Promise.all([SIZES[2],SIZES[3]].map(size=>sources(browser,size)))
  console.log('beamer (Browser): PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
