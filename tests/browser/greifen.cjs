// Greifen, Einheit wechseln und neue Umformungen mit Maus, Finger und Tastatur: node tests/browser/greifen.cjs
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const shots=process.env.SHOTS

async function load(page,expr){await page.evaluate(s=>{const b=mathblock(s,20,200);state.blocks=[b];state.tipDone=true;active=b.id;selected=null;tapSource=null;mode='math';view='board';render();remove6()},expr)}
const line=page=>page.evaluate(()=>estr(last(state.blocks[0]).e))
const at=(page,sel,dx=.5)=>page.evaluate(([sel,dx])=>{const r=document.querySelector('.current '+sel).getBoundingClientRect();return [r.left+r.width*dx,(r.top+r.bottom)/2]},[sel,dx])
const node=p=>'.node[data-path="'+p+'"]',op=p=>'.op[data-op="'+p+'"]',rel='[data-rel]'
const grabbed=page=>page.evaluate(()=>({unit:[...document.querySelectorAll('.g-grab')].map(n=>n.dataset.path),sign:document.querySelectorAll('.g-sign').length,label:document.querySelector('.g-floating small')?.textContent??'',then:document.querySelector('.g-floating span')?.textContent??''}))
const pop=page=>page.locator('#pop6')
const button=(page,name)=>pop(page).getByRole('button',{name,exact:true})

// Zeiger: Maus und Finger mit derselben Schnittstelle
async function pointer(page,touch){
 if(!touch)return {down:async p=>{await page.mouse.move(...p);await page.mouse.down()},move:p=>page.mouse.move(...p,{steps:5}),up:()=>page.mouse.up(),tap:p=>page.mouse.click(...p)}
 const cdp=await page.context().newCDPSession(page),send=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]})
 let from
 return {down:async p=>{from=p;await send('touchStart',p)},move:async p=>{for(let i=1;i<=6;i++)await send('touchMove',[from[0]+(p[0]-from[0])*i/6,from[1]+(p[1]-from[1])*i/6]);from=p},up:()=>send('touchEnd'),tap:async p=>{await send('touchStart',p);await send('touchEnd')}}
}

async function run(browser,name,options){
 const context=await browser.newContext(options),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 const touch=!!options.hasTouch,z=await pointer(page,touch),shot=s=>shots&&page.screenshot({path:path.join(shots,name+'-'+s+'.png')})

 // Minus gegriffen: der ganze Summand samt Vorzeichen ist markiert und benannt
 await load(page,'5-3x=2')
 await z.down(await at(page,op('l')))
 let g=await grabbed(page);assert.deepEqual([g.unit,g.sign],[['lb'],1],name+' Griff am Minus')
 await z.move(await at(page,rel))
 g=await grabbed(page);assert.equal(g.label,'Summand: −3·x');assert.match(g.then,/^Loslassen: .*2 \+ 3·x/,name)
 await shot('summand')
 assert.ok(await page.evaluate(()=>{const a=document.querySelector('.g-floating').getBoundingClientRect(),b=document.querySelector('.rail9')?.getBoundingClientRect();return !b||a.bottom<=b.top||a.top>=b.bottom}),name+' Leiste verdeckt')
 await z.up()
 assert.equal((await grabbed(page)).unit.length,0,'Markierung bleibt nicht stehen')

 // Verschachtelt: Ziel ohne Regel sagt, dass sich nichts ändert
 await load(page,'(2x+3)/(x-1)=4')
 await z.down(await at(page,node('laab')))
 await z.move([(await at(page,node('laab')))[0]+60,(await at(page,node('laab')))[1]+120])
 g=await grabbed(page);assert.match(g.label,/x|Zahl|Summand|Variable/);assert.ok(g.then.length>0,name+' ohne Ziel');await z.up()

 // Antippen, größere Einheit wählen, dann an einem Teil davon ziehen: die ganze Einheit kommt mit
 await load(page,'x/2+3x=5')
 await z.tap(await at(page,node('lba')))
 await button(page,'Größere Einheit').click()
 assert.equal(await page.evaluate(()=>selected.path),'lb')
 assert.equal(await pop(page).locator('strong').textContent(),'Summand: 3·x')
 await button(page,'Kleinere Einheit').click();assert.equal(await page.evaluate(()=>selected.path),'lba')
 await button(page,'Größere Einheit').click()
 await z.down(await at(page,node('lba')))
 await z.move(await at(page,rel))
 g=await grabbed(page);assert.equal(g.label,'Summand: 3·x',name+' gewählte Einheit');assert.deepEqual(g.unit,['lb']);await z.up()
 assert.match(await line(page),/- 3·x = 5 - 3·x/,name)

 // Neue Umformungen aus dem Menü am Term
 for(const [src,p,label,want] of [['6x+9=0','l','Größten Faktor ausklammern','3·(2·x + 3) = 0'],['x^2+6x+9=0','l','Binomische Formel rückwärts','(x + 3)^2 = 0']]){
  await load(page,src)
  await z.tap(await at(page,op(p)));await shot('menue')
  await button(page,label).click()
  assert.equal(await line(page),want,name+' '+label)
 }
 await load(page,'x/2+x/3=5')
 await z.tap(await at(page,node('laa')))
 await button(page,'Größere Einheit').click();await button(page,'Größere Einheit').click()
 assert.equal(await page.evaluate(()=>selected.path),'l')
 await button(page,'Beide Seiten · 6').click()
 assert.equal(await line(page),'(x/2 + x/3)·6 = 5·6',name)

 // Kleinere Einheiten bleiben erreichbar: die Leiste ragt nicht aus dem Fenster
 await load(page,'(2x+4)/(6x)=1')
 await z.tap(await at(page,op('l')));assert.ok(await page.evaluate(()=>{const r=document.querySelector('#pop6')?.getBoundingClientRect();return !r||r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1}))

 assert.deepEqual(errors,[],name);await context.close()
}

;(async()=>{
 const browser=await chromium.launch()
 await run(browser,'maus',{viewport:{width:1024,height:768}})
 await run(browser,'finger',{viewport:{width:390,height:844},hasTouch:true,isMobile:true})

 // Während des Ziehens: Pfeiltasten und Mausrad wechseln die Einheit
 const page=await(await browser.newContext({viewport:{width:1024,height:768}})).newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));await page.goto(url)
 await load(page,'x/(x+1)+2=5')
 const a=await at(page,node('labaa'))
 await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(a[0]+40,a[1]+90,{steps:5})
 const seen=[(await grabbed(page)).label]
 for(const key of ['ArrowUp','ArrowUp','ArrowDown']){await page.keyboard.press(key);seen.push((await grabbed(page)).label)}
 await page.mouse.wheel(0,-100);await page.waitForTimeout(50);seen.push((await grabbed(page)).label)
 assert.deepEqual(seen,['Summand: x','Nenner: x + 1','Summand: x/(x + 1)','Nenner: x + 1','Summand: x/(x + 1)'])
 await page.mouse.up()

 // Tastatur: Pfeil hoch und runter
 await load(page,'x/(x+1)+2=5')
 await page.locator('.current [data-kb][data-path="labaa"]').focus()
 await page.keyboard.press('ArrowUp');assert.equal(await page.evaluate(()=>selected.path),'lab')
 await page.keyboard.press('ArrowUp');assert.equal(await page.evaluate(()=>selected.path),'la')
 await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>selected.path),'lab')

 assert.deepEqual(errors,[]);await browser.close();console.log('greifen (Browser): PASS')
})().catch(e=>{console.error(e);process.exit(1)})
