// Manifest, Icons, CSP und die Regeln des Service Workers ohne Browser. node tests/pwa.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert')
const html=fs.readFileSync('index.html','utf8')
const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1]
assert.equal(csp,"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; manifest-src 'self'; worker-src 'self'")
// Unter file:// darf nichts nachgeladen werden: Verweise entstehen erst im Skript
assert(!/<link[^>]+rel="?(manifest|icon|apple-touch-icon)/.test(html.split('<script>')[0]))

const m=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'))
assert.deepEqual([m.start_url,m.scope,m.display,m.lang,m.short_name],['./','./','standalone','de','Termwerk'])
assert(!JSON.stringify(m).includes('://'),'nur relative Adressen')
const png=name=>{const b=fs.readFileSync(name);assert.equal(b.subarray(1,4).toString(),'PNG',name);assert(b.length<25000,name+' '+b.length);return b.readUInt32BE(16)+'x'+b.readUInt32BE(20)}
for(const i of m.icons)assert.equal(png(i.src),i.sizes,i.src)
assert.deepEqual(m.icons.map(i=>i.sizes+' '+(i.purpose||'any')),['192x192 any','512x512 any','512x512 maskable'])
assert.equal(png('icons/apple-touch-icon.png'),'180x180')

// Service Worker mit nachgebildeter Umgebung
const handlers={},deleted=[],scope='https://schule.example/mathe/'
const own='termwerk-/mathe/-v',names=['termwerk-/mathe/-v0','termwerk-/anderswo/-v1','andere-app','termwerk-/mathe/-v1']
const ctx={URL,Response,Headers,console,location:{origin:'https://schule.example'},
 caches:{keys:async()=>names,delete:async n=>(deleted.push(n),true),open:async()=>({match:async()=>new Response('x'),put:async()=>{}})},
 fetch:async()=>{throw Error('kein Netz')},setTimeout,clearTimeout,
 self:{registration:{scope},addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{},clients:{claim:async()=>{},matchAll:async()=>[]}}}
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx)
const handled=(url,mode='no-cors',method='GET')=>{let answered=false;handlers.fetch({request:{url,mode,method},respondWith(p){answered=true;p.catch?.(()=>{})},waitUntil(p){p.catch?.(()=>{})}});return answered}
for(const url of [scope,scope+'index.html',scope+'?a=1#t1=abc',scope+'index.html?x'])assert(handled(url,'navigate'),url)
for(const name of ['manifest.webmanifest',...m.icons.map(i=>i.src),'icons/apple-touch-icon.png'])assert(handled(scope+name),name)
for(const url of [scope+'andere.html',scope+'unter/index.html','https://schule.example/','https://schule.example/andere/','https://fremd.example/mathe/'])assert(!handled(url,'navigate'),url)
assert(!handled(scope+'daten.json'));assert(!handled(scope+'icons/anderes.png'));assert(!handled(scope,'navigate','POST'))
let wait;handlers.activate({waitUntil:p=>wait=p})
// Beim Einrichten muss das Manifest wirklich eines sein, auch wenn es als Text ankommt
const install=manifest=>{const put=[];ctx.caches.open=async()=>({match:async()=>undefined,put:async u=>put.push(u)})
 ctx.fetch=async url=>{const body=url===scope?'<title>Termwerk</title></html>':url.endsWith('manifest.webmanifest')?manifest:'PNG'
  const res=new Response(body,{headers:{'Content-Type':url.endsWith('.png')?'image/png':'text/plain'}})
  Object.defineProperties(res,{type:{value:'basic'},url:{value:url}});return res}
 let done;handlers.install({waitUntil:p=>done=p});return done.then(()=>put.length,()=>-1)}
wait.then(async()=>{assert.deepEqual(deleted,['termwerk-/mathe/-v0']);assert(own)
 assert.equal(await install('<!DOCTYPE html><title>Anmeldung</title>'),-1,'Anmeldeseite als Text')
 assert.equal(await install('Bitte anmelden'),-1);assert.equal(await install('{"name":"Andere"}'),-1)
 assert.equal(await install(fs.readFileSync('manifest.webmanifest','utf8')),6)
 console.log('pwa: PASS')}).catch(e=>{console.error(e);process.exit(1)})
