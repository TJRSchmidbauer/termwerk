// Service Worker echt im Browser, eigener Server im Unterpfad /Termwerkstatt/. node tests/browser/pwa.cjs
// Mit SHOTS=Ordner werden Bildschirmfotos abgelegt.
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path'),http=require('http'),{pathToFileURL}=require('url')
const root=path.join(__dirname,'..','..'),read=n=>fs.readFileSync(path.join(root,n))
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',txt:'text/plain'}

// Server mit Störungen: mode = ok | portal | fremd200 | swfremd | 500 | kurz | slow
const site={mode:'ok',neu:'',sw:'1',hits:[]}
const page=()=>String(read('index.html')).replace(/render\(\);save\(\);\s*<\/script>/,m=>site.neu?'window.termwerkFassung='+JSON.stringify(site.neu)+'\n'+m:m)
const portal=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':types.html,'Access-Control-Allow-Origin':'*'});r.end('<!DOCTYPE html><html><head><title>Termwerk – Anmeldung im Schul-WLAN</title></head><body>Bitte anmelden</body></html>')})
let portalURL,server,port=0,base
function answer(q,r){
 const url=new URL(q.url,'http://x');site.hits.push(url.pathname)
 const send=(code,type,body)=>{r.writeHead(code,{'Content-Type':type,'Cache-Control':'max-age=600'});r.end(body)}
 if(site.mode==='portal'){r.writeHead(302,{Location:portalURL});return r.end()}
 if(site.mode==='fremd200')return send(200,types.html,'<!DOCTYPE html><html><head><title>Anmeldung</title></head><body>Bitte anmelden</body></html>')
 // nur der Seitenaufruf selbst kommt durch, alles Nachgeladene sieht die Anmeldeseite
 if(site.mode==='swfremd'&&q.headers['sec-fetch-mode']!=='navigate'&&!url.pathname.endsWith('sw.js'))return send(200,types.html,'<!DOCTYPE html><title>Anmeldung</title></html>')
 if(site.mode==='500')return send(500,types.html,'<title>Termwerk</title></html>Fehler')
 let name=url.pathname.replace(/^\/Termwerkstatt\//,'')
 if(url.pathname==='/andere/')return send(200,types.html,'<title>Andere Seite</title>')
 if(!url.pathname.startsWith('/Termwerkstatt/'))return send(404,types.txt,'nichts')
 if(name===''||name==='index.html'){
  const body=site.mode==='kurz'?page().slice(0,200000):page()
  return site.mode==='slow'?setTimeout(()=>send(200,types.html,body),4500):send(200,types.html,body)
 }
 if(name==='sw.js')return send(200,types.js,String(read('sw.js')).replace("VERSION='1'","VERSION='"+site.sw+"'"))
 if(name==='daten.txt')return send(200,types.txt,'fremd')
 if(!/^(manifest\.webmanifest|icons\/[\w-]+\.png)$/.test(name)||!fs.existsSync(path.join(root,name)))return send(404,types.txt,'nichts')
 send(200,types[name.split('.').pop()],read(name))
}
const sockets=new Set()
async function start(){server=http.createServer(answer);server.on('connection',s=>{sockets.add(s);s.on('close',()=>sockets.delete(s))});await new Promise(ok=>server.listen(port,'127.0.0.1',ok));port=server.address().port;base='http://localhost:'+port+'/Termwerkstatt/'}
async function stop(){for(const s of sockets)s.destroy();await new Promise(ok=>server.close(ok))}

async function open(context,url=base){
 const p=await context.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errors.push(m.text())})
 await p.goto(url);return p
}
// waitForFunction wartet nicht auf Versprechen, deshalb selbst nachfragen
async function until(p,fn,what){for(const end=Date.now()+12000;;){if(await p.evaluate(fn))return;assert(Date.now()<end,'Zeit um: '+what);await p.waitForTimeout(100)}}
const ready=p=>until(p,async()=>{if(!navigator.serviceWorker.controller)return false;for(const n of await caches.keys())if(await(await caches.open(n)).match(new URL('./',location.href).href,{ignoreVary:true}))return true;return false},'offline bereit')
const cached=p=>p.evaluate(async()=>{for(const n of await caches.keys())if(n.startsWith('termwerk-/Termwerkstatt/')){const r=await(await caches.open(n)).match(new URL('./',location.href).href,{ignoreVary:true});if(r)return r.text()}return ''})
const fassung=p=>p.evaluate(()=>window.termwerkFassung??'alt')
const banner=p=>p.locator('#pwaNew')
const poke=p=>p.evaluate(()=>window.dispatchEvent(new Event('online')))
const app=async p=>{assert.equal(await p.title(),'Termwerk – Algebra zum Anfassen');await p.locator('.block').first().waitFor()}
const shot=async(p,name)=>{if(!process.env.SHOTS)return;for(const [n,width,height] of [['1280',1280,800],['390',390,844],['320',320,568]]){await p.setViewportSize({width,height});await p.screenshot({path:path.join(process.env.SHOTS,name+'-'+n+'.png')});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+n)}await p.setViewportSize({width:1280,height:800})}

async function main(){
 await new Promise(ok=>portal.listen(0,'127.0.0.1',ok));portalURL='http://127.0.0.1:'+portal.address().port+'/login'
 await start()
 const browser=await chromium.launch()
 const fresh=async()=>{const c=await browser.newContext({viewport:{width:1280,height:800}});c.setDefaultTimeout(12000);return c}
 try{
  // file://: nichts wird registriert oder nachgeladen
  let context=await fresh(),p=await open(context,pathToFileURL(path.join(root,'index.html')).href)
  await app(p);await p.waitForTimeout(500);assert.deepEqual(p.errors,[],'file://')
  assert.equal(await p.locator('link[rel=manifest]').count(),0)
  await context.close()

  // Erster Besuch im Schul-WLAN mit Anmeldeseite: nichts Fremdes wird gespeichert
  context=await fresh();p=await open(context);await app(p);await ready(p)
  assert.deepEqual(p.errors,[],'erster Besuch')
  assert.equal(await p.locator('link[rel=manifest]').count(),1)
  const cdp=await context.newCDPSession(p),manifest=await cdp.send('Page.getAppManifest')
  assert.deepEqual(manifest.errors,[]);assert(manifest.url.endsWith('/Termwerkstatt/manifest.webmanifest'))
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(e=>e.errorId!=='in-incognito'),[],'installierbar')
  // Nach frischem Laden kein Hinweis
  await poke(p);await p.waitForTimeout(800);assert.equal(await banner(p).count(),0,'kein falscher Hinweis')

  // Seite „App und Sicherung“ unter einer Webadresse
  await p.evaluate(()=>go('app'));await p.getByText('Offline bereit: Termwerk startet auch ohne Netz.').waitFor()
  assert((await p.locator('#pwaApp').textContent()).includes('Zum Home-Bildschirm'))
  await shot(p,'app-web');await p.evaluate(()=>go('board'))

  // Offline neu laden, Arbeit bleibt, Links mit Aufgabe funktionieren
  await p.evaluate(()=>{state.blocks.push(Object.assign(mathblock('3x=9'),{x:14,y:260}));render();save()})
  const link=await p.evaluate(()=>shareEncode([{k:'a',t:'Offline geteilt',p:'',s:['4x=8'],h:''}]))
  await context.setOffline(true);await p.reload();await app(p);assert.equal(await p.locator('.block').count(),2)
  for(const url of [base+link,base+'index.html?a=1'+link]){
   await p.goto('about:blank');await p.goto(url);await p.getByRole('heading',{name:'Aufgaben für dich'}).waitFor();await p.getByText('Offline geteilt').waitFor()
  }
  await context.setOffline(false)

  // Server ganz aus: auch ein neuer Tab startet; andere Adressen bleiben unberührt
  await stop()
  await p.goto(base);await app(p)
  const second=await open(context,base+'index.html');await app(second);await second.close()
  for(const other of ['http://localhost:'+port+'/andere/',base+'daten.txt']){const extra=await context.newPage();await assert.rejects(extra.goto(other),'nicht aus dem Speicher: '+other);await extra.close()}
  await start()
  await p.goto('http://localhost:'+port+'/andere/');assert.equal(await p.title(),'Andere Seite')
  await p.goto(base);await app(p)

  // Störungen ersetzen die gute Fassung nie
  const good=await cached(p);assert(good.includes('<title>Termwerk'))
  for(const mode of ['portal','fremd200','500','kurz']){
   site.mode=mode;await p.reload();await app(p);await poke(p);await p.waitForTimeout(500)
   assert.equal(await cached(p),good,mode);assert.equal(await banner(p).count(),0,mode)
  }
  site.mode='ok'

  // Neue Fassung: nach Neuladen sofort sichtbar
  site.neu='zwei';await p.reload();await app(p);assert.equal(await fassung(p),'zwei');await p.waitForTimeout(500);assert.equal(await banner(p).count(),0)
  // Offener Tab bekommt nur einen Hinweis und lädt erst auf Wunsch
  await p.evaluate(()=>window.merker=1)
  site.neu='drei';await poke(p);await banner(p).waitFor()
  assert.equal(await p.evaluate(()=>window.merker),1,'nicht von selbst neu geladen')
  assert((await banner(p).textContent()).includes('Neue Fassung bereit – neu laden'))
  await shot(p,'hinweis')
  await p.getByRole('button',{name:'neu laden'}).click()
  await p.waitForFunction(()=>window.termwerkFassung==='drei');await app(p);assert.equal(await p.locator('.block').count(),2)
  assert.equal(await banner(p).count(),0)

  // Langsames Netz: nach 3 Sekunden aus dem Speicher, die späte neue Fassung wird gemeldet
  site.neu='vier';site.mode='slow'
  const before=Date.now();await p.reload();const took=Date.now()-before
  assert(took>2800&&took<4400,'aus dem Speicher nach '+took);assert.equal(await fassung(p),'drei')
  await banner(p).waitFor();site.mode='ok'
  await p.reload();assert.equal(await fassung(p),'vier')

  // Neuer Service Worker: nur eigene alte Speicher verschwinden
  await p.evaluate(async()=>{await caches.open('andere-app');await caches.open('termwerk-/anderswo/-v1')})
  site.sw='2';site.neu='fünf';await poke(p)
  await until(p,async()=>{const n=await caches.keys();return n.includes('termwerk-/Termwerkstatt/-v2')&&!n.includes('termwerk-/Termwerkstatt/-v1')},'neuer Speicher')
  assert.deepEqual((await p.evaluate(()=>caches.keys())).sort(),['andere-app','termwerk-/Termwerkstatt/-v2','termwerk-/anderswo/-v1'])
  await banner(p).waitFor();assert.equal(await fassung(p),'vier')
  await ready(p);await context.setOffline(true);await p.reload();await app(p);assert.equal(await fassung(p),'fünf')
  await context.setOffline(false);await context.close()

  // Anmeldeseite, während der Service Worker eingerichtet wird: nichts wird gespeichert
  context=await fresh();site.neu='';site.sw='1';site.mode='swfremd'
  p=await open(context);await app(p);await p.waitForTimeout(1500)
  assert.equal(await p.evaluate(async()=>(await caches.keys()).length&&!!await caches.match(new URL('./',location.href).href,{ignoreVary:true})),false,'keine fremde Seite gespeichert')
  assert.equal(await p.evaluate(()=>!!navigator.serviceWorker.controller),false)
  site.mode='ok';await p.reload();await ready(p);assert((await cached(p)).includes('<title>Termwerk – Algebra'))
  await context.close()
 }finally{await browser.close();await stop();await new Promise(ok=>portal.close(ok))}
}
main().then(()=>console.log('pwa (Browser): PASS'),e=>{console.error(e);process.exit(1)})
