const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
const store=new Map();let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{store.set(k,String(v))}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};closeModal=()=>{}")

// Daten
assert.equal(t('wayTasks.length'),24)
assert.equal(t('new Set(wayTasks.map(q=>q.id)).size'),24)
assert.deepEqual(JSON.parse(t("JSON.stringify(['zwei-wege','einschraenkung','fehlersuche'].map(f=>wayTasks.filter(q=>q.format===f).length))")),[7,9,8])
assert(t("wayTasks.every(q=>q.hints.length===2&&bankTopics[q.topic]&&safe(parse(q.start)))"))
assert(t("wayTasks.every(q=>q.target&&!('solution' in q)&&!('needsCore' in q)&&!('sig' in q))"))
assert.equal(t("wayTask('gibt-es-nicht')"),undefined)
const target=id=>JSON.parse(t(`JSON.stringify(wayTask('${id}').target)`))
assert.deepEqual(target('eq-zwei-wege-klammer'),{type:'eq',v:'x',values:['10']})
assert.deepEqual(target('quad-zwei-wege-reinquadratisch'),{type:'eq',v:'x',values:['-3','3']})
assert.deepEqual(target('inequality-gesperrt-addieren'),{type:'ineq',v:'x',r:'≥',value:'3'})
assert.deepEqual(target('terms-zwei-wege-gemeinsamer-faktor'),{type:'term',expr:'7x+28'})

// Speicher und Status
assert.equal(t("wayStatus(wayTask('eq-zwei-wege-klammer'))"),'offen')
t("wayUpdate('eq-zwei-wege-klammer',x=>x.ways.push({kinds:['K'],lines:[]}))")
assert.equal(t("wayStatus(wayTask('eq-zwei-wege-klammer'))"),'1 Weg gefunden')
t("wayUpdate('eq-zwei-wege-klammer',x=>x.ways.push({kinds:['B·'],lines:[{e:'x=10',why:'+3'}]}))")
assert.equal(t("wayStatus(wayTask('eq-zwei-wege-klammer'))"),'2 Wege gefunden')
assert.equal(JSON.parse(store.get('termwerk-rechenwege-v1')).v,1)
const leer={v:1,tasks:{}}
for(const kaputt of ['{kaputt','null','[]','{"v":2,"tasks":{}}','{"v":1,"tasks":[]}','{"v":1,"tasks":{"a":null}}','{"v":1,"tasks":{"a":{"solved":true,"found":false,"ways":{}}}}','{"v":1,"tasks":{"a":{"solved":true,"found":false,"ways":[null]}}}']){
 store.set('termwerk-rechenwege-v1',kaputt)
 assert.deepEqual(JSON.parse(t('JSON.stringify(wayLoad())')),leer,kaputt)
}
store.set('termwerk-rechenwege-v1','{kaputt')
assert.equal(t("wayStatus(wayTask('eq-zwei-wege-klammer'))"),'offen')

// Ein kaputter Eintrag fällt allein weg, gültige bleiben, auch nach dem nächsten Schreiben
const gut={solved:true,found:false,ways:[]}
store.set('termwerk-rechenwege-v1',JSON.stringify({v:1,tasks:{'eq-gesperrt-teilen':gut,'eq-zwei-wege-klammer':{solved:true,ways:{}}}}))
assert.deepEqual(JSON.parse(t('JSON.stringify(wayLoad().tasks)')),{'eq-gesperrt-teilen':gut})
assert.equal(t("wayStatus(wayTask('eq-zwei-wege-klammer'))"),'offen')
t("wayUpdate('eq-gesperrt-subtrahieren',x=>x.solved=true)")
assert.deepEqual(JSON.parse(store.get('termwerk-rechenwege-v1')).tasks,{'eq-gesperrt-teilen':gut,'eq-gesperrt-subtrahieren':gut})

// Schreiben gesperrt: der Stand gilt für die laufende Sitzung weiter
t("localStorage.setItem=()=>{throw Error('voll')};wayUpdate('eq-gesperrt-teilen',x=>x.solved=true)")
assert.equal(t("wayStatus(wayTask('eq-gesperrt-teilen'))"),'gelöst')
t("wayUpdate('eq-gesperrt-subtrahieren',x=>x.solved=true)")
assert.equal(t("wayStatus(wayTask('eq-gesperrt-teilen'))"),'gelöst')
assert.equal(t("wayStatus(wayTask('eq-gesperrt-subtrahieren'))"),'gelöst')
t("wayEntry('eq-gesperrt-teilen').solved=false")
assert.equal(t("wayEntry('eq-gesperrt-teilen').solved"),true)
t("localStorage.getItem=()=>{throw Error('gesperrt')}")
assert.equal(t("wayStatus(wayTask('eq-gesperrt-teilen'))"),'gelöst')
// Lesen gesperrt, ohne Stand im Arbeitsspeicher
t("wayMemory=null")
assert.equal(t("wayStatus(wayTask('eq-gesperrt-teilen'))"),'offen')
console.log('PASS')
