// π, Wertetabelle, Zahleneingabe und Graphen im echten Browser. Braucht Playwright: node tests/browser/fix-mathe.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
;(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url)
 const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')})}
 // π: Teilen ohne Dialog und ohne Bedingung
 assert.deepEqual(await page.evaluate(()=>{const b=mathblock('A=π·r^2',20,20);state.blocks.push(b);active=b.id;both(b,'div',V('π'));return [b.steps.length,!!document.querySelector('#modal[open]'),/Definitionsbereich|Weiterer Fall/.test(blockHTML(b))]}),[2,false,false])
 await shot('pi')
 // Wertetabelle
 await page.evaluate(()=>{const b=mathblock('0,1x≤0,3',20,200);state.blocks.push(b);active=b.id;valueTable()})
 assert.equal(await page.locator('#modal[open] .vtable tbody tr').last().locator('td').last().textContent(),'erfüllt')
 await page.evaluate(()=>closeModal())
 // Leerzeichen zwischen Zahlen
 assert.match(await page.evaluate(()=>{try{parse('x=1 000');return ''}catch(e){return e.message}}),/Leerzeichen/)
 // Graphen: Farbe an Bildpunkten in Einheiten prüfen (Kurve grün, Hintergrund hell)
 const look=(expr,points)=>page.evaluate(([expr,points])=>{const c=document.createElement('canvas');c.width=360;c.height=260;c.id='probe-test';document.getElementById('probe-test')?.remove();document.body.append(c);drawGraph(c,{expr});const x=c.getContext('2d');return points.map(([px,py])=>{const [r,g,b]=x.getImageData(Math.round(180+px*20),Math.round(130-py*20),1,1).data;return g-r>40?'kurve':r>240&&g>240&&b>230?'leer':'linie'})},[expr,points])
 assert.deepEqual(await look('200x',[[0,3],[0,-3]]),['kurve','kurve'],'steil sichtbar')
 assert.deepEqual(await look('0,05/(x-0,025)',[[0,0],[0.05,0]]).then(r=>r.map(v=>v==='kurve')),[false,false],'kein Strich über die Polstelle')
 assert.notEqual((await look('(x^2-1)/(x-1)',[[1,2]]))[0],'kurve','offener Kreis')
 assert.equal((await look('x+1',[[1,2]]))[0],'kurve')
 if(process.env.SHOTS){await look('(x^2-1)/(x-1)',[]);await page.locator('#probe-test').screenshot({path:path.join(process.env.SHOTS,'luecke.png')})}
 assert.deepEqual(errors,[])
 await browser.close();console.log('fix-mathe browser: ok')
})().catch(e=>{console.error(e);process.exit(1)})
