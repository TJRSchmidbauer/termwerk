// Kurvendiskussion beim Graphen im echten Browser. Braucht Playwright: node tests/browser/kurve.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
;(async()=>{
 const browser=await chromium.launch()
 for(const size of [{width:1280,height:800},{width:390,height:844,touch:true}]){
  const context=await browser.newContext({viewport:{width:size.width,height:size.height},hasTouch:!!size.touch,isMobile:!!size.touch})
  context.setDefaultTimeout(8000)
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(url)
  const tap=l=>size.touch?l.tap():l.click()
  const show=expr=>page.evaluate(expr=>{state.blocks=[{id:'g1',kind:'graph',x:14,y:18,expr:graphTerm8(expr)}];active='g1';kvOpen.clear();render();save()},expr)
  const pixels=()=>page.locator('canvas[data-graph="g1"]').evaluate(c=>c.toDataURL())
  const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+size.width+'.png'),fullPage:true})}
  const fits=async what=>assert.deepEqual(await page.evaluate(()=>{
   const block=document.querySelector('.block.graph'),b=block.getBoundingClientRect()
   return [...block.querySelectorAll('.kurve,.kurve *')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>b.right+1||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')).map(e=>e.tagName+' '+e.textContent.slice(0,40))
    .concat(b.right>innerWidth+1?['Block '+b.right]:[],document.documentElement.scrollWidth>innerWidth?['Seite']:[])
  }),[],size.width+' '+what)

  await show('(x^2+1)/(x-1)')
  const panel=page.locator('.block.graph .kurve'),head=panel.locator(':scope>summary')
  assert.equal(await panel.locator('.kv-step').count(),0,'zu Beginn geschlossen')
  const plain=await pixels()
  await tap(head)
  await panel.locator('.kv-step').first().waitFor()
  assert.equal(await panel.locator('.kv-step').count(),9)
  assert.equal(await panel.locator('.kv-step[open]').count(),0,'Schritte einzeln aufklappbar')
  assert.notEqual(await pixels(),plain,'Punkte und Asymptoten sind eingezeichnet')
  await fits('Überschriften')
  for(const s of await panel.locator('.kv-step>summary').all())await tap(s)
  const text=await panel.innerText()
  for(const part of ['D = ℝ ∖ {1}','Polstelle mit Vorzeichenwechsel','Schräge Asymptote: y = x + 1','H(1 − √2 | 2 − 2√2)','T(1 + √2 | 2 + 2√2)'])assert(text.includes(part),part+'\n'+text)
  await fits('alles offen');await shot('kurve')
  // offen bleibt offen, auch wenn die Fläche neu gezeichnet wird
  await page.waitForFunction(()=>kvOpen.get('g1').size===9) // toggle kommt nachgereicht
  await page.evaluate(()=>render())
  assert.equal(await panel.locator('.kv-step[open]').count(),9)
  await tap(head)
  await page.waitForFunction(()=>!kvOpen.has('g1'))
  assert.equal(await pixels(),plain,'ohne Kurvendiskussion wieder der reine Graph')
  // nichts davon landet im Speicherstand
  assert.deepEqual(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('termwerk-v1')).blocks[0]).sort()),['expr','id','kind','x','y'])

  await show('(123x^2-4567x+89)/(x^2-4x+4)');await tap(head);await panel.locator('.kv-step').first().waitFor()
  for(const s of await panel.locator('.kv-step>summary').all())await tap(s)
  await fits('große Zahlen')

  // offene Kurvendiskussion liegt deckend über dem Block darunter
  await page.evaluate(()=>{state.blocks=[{id:'g1',kind:'graph',x:14,y:18,expr:graphTerm8('1/(x-1)')},mathblock('2x+5=11',14,545)];active=state.blocks[1].id;kvOpen.clear();render();save()})
  await tap(head);await panel.locator('.kv-step').first().waitFor()
  assert.deepEqual(await page.evaluate(()=>{const g=document.querySelector('.block.graph'),m=document.querySelector('.block.math').getBoundingClientRect(),bg=getComputedStyle(g).backgroundColor
   const hidden=[...g.querySelectorAll('.kv-step>summary')].filter(el=>{const r=el.getBoundingClientRect(),y=r.top+r.height/2,x=r.left+20;return y>0&&y<innerHeight&&y>m.top&&y<m.bottom&&!g.contains(document.elementFromPoint(x,y))}).length
   return [hidden,/rgba\(.*, 0(\.\d+)?\)|transparent/.test(bg)]}),[0,false],'Block darunter verdeckt die Kurvendiskussion')

  await show('sin(x)');await tap(head);await panel.locator('.kv-none').waitFor()
  assert((await panel.innerText()).includes('Trigonometrische Funktionen werden noch nicht unterstützt'))
  await fits('nicht unterstützt')
  assert.deepEqual(errors,[])
  await context.close()
 }
 await browser.close()
 console.log('browser kurve: PASS')
})().catch(e=>{console.error(e);process.exit(1)})
