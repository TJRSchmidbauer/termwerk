// Termwerk ohne Netz. Fasst nur die eigenen Dateien an; VERSION erhöhen, wenn sich Manifest oder Icons ändern.
const VERSION='1'
const SCOPE=self.registration.scope
const PREFIX='termwerk-'+new URL(SCOPE).pathname+'-v'
const CACHE=PREFIX+VERSION
const PAGE=SCOPE // die eine Seite, unter jeder Adresse dieselbe
const FILES={'manifest.webmanifest':null,'icons/icon-192.png':/^image\/png/,'icons/icon-512.png':/^image\/png/,'icons/icon-maskable-512.png':/^image\/png/,'icons/apple-touch-icon.png':/^image\/png/}
const MATCH={ignoreVary:true}
const WAIT=3000

// Nur vollständige Antworten vom eigenen Ursprung, ohne Umleitung
async function load(url,cache){
 const res=await fetch(url,{cache,credentials:'same-origin'})
 if(res.status!==200||res.redirected||res.type!=='basic'||new URL(res.url).origin!==location.origin)throw Error('Antwort unbrauchbar')
 return res
}
function copy(body,res){
 const headers=new Headers(res.headers)
 headers.delete('content-encoding');headers.delete('content-length')
 return new Response(body,{status:200,headers})
}
// Eine Anmeldeseite im Schul-WLAN oder eine halbe Datei ist nicht Termwerk
async function loadPage(cache){
 const res=await load(PAGE,cache),text=await res.text()
 if(!text.includes('<title>Termwerk')||!/<\/html>\s*$/.test(text))throw Error('Das ist nicht Termwerk')
 return {text,response:copy(text,res)}
}
async function loadFile(name,cache){
 const res=await load(SCOPE+name,cache)
 const kind=FILES[name]
 if(kind){
  if(!kind.test(res.headers.get('content-type')??''))throw Error('Falsche Art')
  return copy(await res.arrayBuffer(),res)
 }
 // Manifest: die Angabe der Art reicht nicht, es muss das eigene sein
 const text=await res.text(),manifest=JSON.parse(text)
 if(manifest?.short_name!=='Termwerk'||typeof manifest.start_url!=='string'||!Array.isArray(manifest.icons)||!manifest.icons.length)throw Error('Kein Manifest von Termwerk')
 return copy(text,res)
}
// Kennung aus Skript und Gestaltung. Die Seite bildet dieselbe (pwaSign).
function sign(text){
 const script=text.match(/<script>([\s\S]*?)<\/script>/)
 const styles=[text.slice(0,script?.index).match(/<style>([\s\S]*?)<\/style>/)?.[1]??'']
 for(const m of text.slice(text.lastIndexOf('</script>')).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g))styles.push(m[1])
 const all=((script?.[1]??'')+styles.join('')).replace(/\r\n?/g,'\n')
 let h=2166136261
 for(let i=0;i<all.length;i++){h^=all.charCodeAt(i);h=Math.imul(h,16777619)}
 return all.length+'.'+(h>>>0).toString(36)
}
async function tell(text,client){
 const note={type:'neue-fassung',sig:sign(text)}
 const clients=client?[client]:await self.clients.matchAll({type:'window'})
 for(const c of clients)c.postMessage(note) // die Seite vergleicht selbst und schweigt, wenn sie aktuell ist
}
// Speichern; hat sich die Seite geändert, erfahren es die offenen Fenster
async function store(page){
 const cache=await caches.open(CACHE),old=await cache.match(PAGE,MATCH),before=old&&await old.text()
 if(before===page.text)return
 await cache.put(PAGE,page.response.clone())
 if(before!==undefined)await tell(page.text)
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const page=await loadPage('reload'),files=await Promise.all(Object.keys(FILES).map(async name=>[name,await loadFile(name,'reload')]))
 const cache=await caches.open(CACHE)
 for(const [name,res] of files)await cache.put(SCOPE+name,res)
 await cache.put(PAGE,page.response)
 await self.skipWaiting() // lädt nichts neu, die offene Seite bleibt
})()))

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(n=>n.startsWith(PREFIX)&&n!==CACHE)
 await Promise.all(old.map(n=>caches.delete(n)))
 await self.clients.claim()
 if(old.length){const page=await (await caches.open(CACHE)).match(PAGE,MATCH);if(page)await tell(await page.text())}
})()))

// Seite zuerst aus dem Netz, höchstens 3 s, sonst aus dem Speicher
async function navigate(event){
 const cached=await (await caches.open(CACHE)).match(PAGE,MATCH)
 const fresh=loadPage('no-cache').then(async page=>{const res=page.response.clone();await store(page).catch(()=>{});return res})
 if(!cached)return fresh.catch(()=>fetch(event.request))
 event.waitUntil(fresh.catch(()=>{}))
 let timer
 const slow=new Promise(done=>timer=setTimeout(()=>done(cached.clone()),WAIT))
 return Promise.race([fresh.catch(()=>cached.clone()),slow]).finally(()=>clearTimeout(timer))
}
async function file(event,name){
 const cache=await caches.open(CACHE),cached=await cache.match(SCOPE+name,MATCH)
 if(cached)return cached
 try{const res=await loadFile(name,'no-cache');await cache.put(SCOPE+name,res.clone()).catch(()=>{});return res}catch{return fetch(event.request)}
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),address=url.origin+url.pathname
 if(request.method!=='GET'||!address.startsWith(SCOPE))return
 const name=address.slice(SCOPE.length)
 if(request.mode==='navigate'){if(name===''||name==='index.html')event.respondWith(navigate(event).catch(()=>fetch(request)))}
 else if(Object.hasOwn(FILES,name))event.respondWith(file(event,name).catch(()=>fetch(request)))
})

// Die offene Seite fragt nach, ob es Neueres gibt
self.addEventListener('message',event=>{
 const {type,sig}=event.data??{}
 if(type!=='pruefen'||!event.source)return
 event.waitUntil((async()=>{
  try{const page=await loadPage('no-cache');await store(page)}catch{}
  const cached=await (await caches.open(CACHE)).match(PAGE,MATCH),text=cached&&await cached.text()
  if(text&&sign(text)!==sig)await tell(text,event.source)
 })())
})
