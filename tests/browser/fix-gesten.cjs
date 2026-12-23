// Direkte Manipulation im echten Browser. Braucht Playwright: node tests/browser/fix-gesten.cjs
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href

async function load(page,expr){await page.evaluate(s=>{const b=mathblock(s,20,160);state.blocks=[b];state.tipDone=true;active=b.id;selected=null;tapSource=null;mode='math';view='board';render();remove6()},expr)}
const line=page=>page.evaluate(()=>estr(last(state.blocks[0]).e))
// Am rechten Rand (Ziffer, nicht Vorzeichen) greifen und aufs Relationszeichen ziehen
async function dragToRel(page,p){
 const g=await page.evaluate(p=>{const q=document.querySelector('.current .node[data-path="'+p+'"]').getBoundingClientRect(),r=document.querySelector('.current [data-rel]').getBoundingClientRect();return {a:[q.right-7,(q.top+q.bottom)/2],r:[(r.left+r.right)/2,(r.top+r.bottom)/2]}},p)
 await page.mouse.move(...g.a);await page.mouse.down();await page.mouse.move(g.a[0]+10,g.a[1]+10);await page.mouse.move(...g.r,{steps:6});await page.mouse.up()
}

;(async()=>{
 const browser=await chromium.launch(),page=await(await browser.newContext({viewport:{width:1024,height:768}})).newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)

 // 1: Ziffer einer negativen Zahl greifen
 for(const [src,p,want] of [['x-(-3)=7','lba','= 7 + (-3)'],['-3x=12','la','= 12/(-3)'],['x/(-3)=4','lba','= 4·(-3)'],['x*(-2)=8','lba','= 8/(-2)']]){
  await load(page,src);await dragToRel(page,p);const got=await line(page);assert(got.includes(want),src+': '+got)
 }

 // 2: Exponent aufs Gleichheitszeichen: keine Umformung, erklärender Hinweis, keine Rechenleiste
 await load(page,'x^2+3=12');await dragToRel(page,'lab')
 assert.equal(await page.evaluate(()=>state.blocks[0].steps.length),1);assert.match(await page.evaluate(()=>document.body.innerText),/Hochzahl/)

 // 8: Griffe an Hochzahlen mindestens 28x36 px, ohne das Schriftbild zu ändern – das Rechenzeichen daneben behält Vorrang
 for(const [src,p,vp] of [['2x^2=18','lbb'],['x^2+3=12','lab'],['x^(1/2)=3','lbaa'],['x^(1/2)=3','lbab']]){
  await load(page,src)
  const miss=await page.evaluate(p=>{const el=document.querySelector('.current .node[data-path="'+p+'"]'),r=el.getBoundingClientRect(),x=r.left,t=r.top
   // oben im Bruch liegt die untere Ziffer darüber: dort unten nicht prüfen
   const pts=[[-2,12],[24,12],[8,0],[-2,0],[24,0]].concat(p==='lbaa'?[]:[[8,33],[24,33]])
   if(Math.round(r.width)!==16||Math.round(r.height)!==24)return 'Schriftbild '+r.width+'x'+r.height
   const ops=[...document.querySelectorAll('.current .op')].map(o=>o.getBoundingClientRect()),onOp=(a,b)=>ops.some(o=>a>=o.left&&a<=o.right&&b>=o.top&&b<=o.bottom)
   return pts.filter(([dx,dy])=>!onOp(x+dx,t+dy)&&document.elementFromPoint(x+dx,t+dy)!==el).join(';')},p)
  assert.equal(miss,'',src+' '+p+' Trefferfläche')
 }

 assert.deepEqual(errors,[])
 await browser.close();console.log('fix-gesten (Browser): alle Prüfungen bestanden')
})().catch(e=>{console.error(e);process.exit(1)})
