// Sicherung: Format, Prüfung, Ergänzen, Ersetzen, voller Speicher. node tests/sicherung.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},close(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
// Speicher mit einstellbarer Grenze (Zeichen insgesamt)
const disk=new Map();let quota=Infinity,blocked=false,writes=0
const storage={getItem:k=>{if(blocked)throw Error('gesperrt');return disk.has(k)?disk.get(k):null},setItem(k,v){if(blocked)throw Error('gesperrt');let n=String(v).length;for(const [o,x] of disk)if(o!==k)n+=x.length;if(n>quota)throw Error('QuotaExceededError');writes++;disk.set(k,String(v))},removeItem(k){disk.delete(k)}}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:storage,document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};closeModal=()=>{};msg=()=>{}")
const j=s=>JSON.parse(t(`JSON.stringify(${s})`))
const read=text=>{ctx.text=text;return t('backupRead(text)')}
const apply=(text,how)=>{ctx.text=text;ctx.how=how;return t('backupApply(backupRead(text),how)')}
const make=()=>JSON.parse(t('backupMake().text'))
const stored=()=>Object.fromEntries(disk)
const wipe=()=>{disk.clear();quota=Infinity;blocked=false;t("state={title:'Meine Arbeitsfläche',blocks:[],settings:{...defaults},progress:{},ink:[]};undo=[];redo=[];wayMemory=null;txtMemory=null;save()")}

// Ein Stand mit allem, was dazugehört
const task={title:'Eigene',grade:'7',start:'2x+1=5',goal:'x=2',help:'Tipp',allowed:['sub','div']}
function fill(){
 wipe()
 t(`state.title='Gerät A';var b=mathblock('2x+1=5',0,0);state.blocks.push(b);both(b,'sub',N(1));both(b,'div',N(2))
 state.blocks.push({id:uid(),kind:'note',x:1,y:2,text:'Hallo <img src=x onerror=alert(1)>'},{id:uid(),kind:'graph',x:3,y:4,expr:'x^2-2'},{id:uid(),kind:'image',x:5,y:6,src:'data:image/png;base64,iVBORw0KGgo='})
 state.blocks.push(wayBlock(wayTask('eq-zwei-wege-klammer')))
 state.ink.push({color:'#2E2A28',points:[[1,2],[3,4]]});state.custom=[${JSON.stringify(task)}];state.records=[{topic:'Brüche',event:0},{topic:'Brüche',event:0},{topic:'Terme',event:1}];state.explanations={0:'weil'};save()
 wayUpdate('eq-zwei-wege-klammer',x=>{x.solved=true;x.ways.push({kinds:['div'],lines:[{e:parse('4(x-3)=28'),why:'Start'}]})})
 txtUpdate(txtTasks[0].id,x=>{x.marks=[0,1];x.step=2})`)
}
fill()
const file=make(),name=t('backupMake().name')
assert.match(name,/^Termwerk-Sicherung-\d{4}-\d\d-\d\d\.json$/)
assert.deepEqual([file.app,file.art,file.v],['Termwerk','sicherung',1])
assert.equal(file.blatt.blocks.length,5);assert.deepEqual(file.eigeneAufgaben,[task]);assert.equal(file.lernspuren.length,3)
assert.equal(file.blatt.custom,undefined);assert.equal(file.blatt.records,undefined)
assert.equal(file.rechenwege.tasks['eq-zwei-wege-klammer'].solved,true)
assert.equal(Object.values(file.textaufgaben)[0].step,2)
const text=JSON.stringify(file)
const info=read(text).info
assert.deepEqual([info.rechnungen,info.geloest,info.eigene],[2,1,1]);assert(info.datum)

// Fehlerhafte Dateien ändern nichts
const before=stored(),memory=()=>t('JSON.stringify(state)'),mem=memory()
const bad=(change,what,re=/./)=>{const f=structuredClone(file);const out=change(f)??f;const s=typeof out==='string'?out:JSON.stringify(out);assert.throws(()=>apply(s,'replace'),e=>re.test(e.message),what);assert.deepEqual(stored(),before,what);assert.equal(memory(),mem,what)}
bad(()=>'{"app":"Termwerk"','abgeschnitten')
bad(()=>'[]','Liste');bad(()=>'null','null');bad(f=>({app:f.app,art:f.art,v:1}),'leer')
bad(f=>{f.v=2},'neuere Fassung',/neueren Fassung/)
bad(f=>{f.blatt.blocks[0].steps[0].e.l={t:'n',n:'<img src=x onerror=alert(1)>',d:1}},'Zahl als Text')
bad(f=>{f.blatt.blocks[0].steps[0].e.l={t:'div',a:{t:'n',n:1,d:1},b:{t:'n',n:0,d:1}}},'durch null')
bad(f=>{f.blatt.blocks[0].steps[0].e.l={t:'zauber'}},'unbekannter Knoten')
bad(f=>{f.blatt.blocks[0].steps=[]},'ohne Zeile')
bad(f=>{f.blatt.blocks[0].kind='script'},'unbekannter Block')
bad(f=>{f.blatt.blocks[0].x='1'},'Ort')
bad(f=>{f.blatt.blocks[3].src='data:image/png;base64,a"onerror="alert(1)'},'Bild')
bad(f=>{f.blatt.blocks[2].expr='alert(1)'},'Graph')
bad(f=>{f.blatt.ink=[{color:'#000000'}]},'Stift')
bad(f=>{f.eigeneAufgaben[0].start='x=1/0'},'eigene Aufgabe')
bad(f=>{f.eigeneAufgaben={}},'eigene Aufgaben keine Liste')
bad(f=>{f.lernspuren=[{topic:'a',event:7}]},'Lernspur')
bad(f=>{f.rechenwege.tasks['eq-zwei-wege-klammer'].ways[0].lines[0].e.l={t:'n',n:'x',d:1}},'Weg')
bad(f=>{f.rechenwege={v:1,tasks:[]}},'Wege')
bad(f=>{f.textaufgaben=[1]},'Textaufgaben')
bad(f=>JSON.stringify(f).replace('"explanations"','"__proto__"'),'__proto__')
bad(f=>{f.blatt.blocks[0].assignment={title:'a',goal:5,help:'',allowed:[]}},'Aufgabe am Block')
bad(()=>' '.repeat(21e6),'zu groß',/zu groß/)

// Alles ersetzen: gleicher Stand, Rückgängig machen
wipe();t("state.title='Gerät B';state.blocks=[mathblock('x+1=2')];save();txtUpdate(txtTasks[1].id,x=>{x.marks=[0]})")
const own=stored(),ownState=memory()
assert.equal(apply(text,'replace'),true)
assert.equal(j('state.title'),'Gerät A');assert.equal(j('state.blocks').length,5);assert.equal(j('state.custom').length,1);assert.equal(j('state.records').length,3)
assert.equal(t("wayEntry('eq-zwei-wege-klammer').solved"),true);assert.equal(t('txtEntry(txtTasks[0].id).step'),2);assert.equal(t('txtStatus(txtTasks[1].id)'),'offen')
assert.equal(JSON.parse(disk.get('termwerk-v1')).title,'Gerät A')
assert.equal(t('undo.length'),1,'Rückgängig am Blatt geht weiter');t('restore(undo,redo)');assert.equal(j('state.title'),'Gerät B');t('restore(redo,undo)')
assert.equal(t('backupRevert()'),true);assert.deepEqual(stored(),own);assert.equal(memory(),ownState)

// Voller Speicher: alles bleibt wie vorher, bei jeder Grenze
for(const mode of ['replace','merge']){
 wipe();t("state.blocks=[mathblock('x+1=2')];save();txtUpdate(txtTasks[1].id,x=>{x.marks=[0]})")
 const was=stored(),wasState=memory();let full=0
 const size=()=>[...disk.values()].reduce((s,v)=>s+v.length,0),base=size()
 for(let extra=0;;extra+=97){
  quota=base+extra
  const ok=apply(text,mode)
  if(ok)break
  full++;assert.deepEqual(stored(),was,mode+' '+extra);assert.equal(memory(),wasState)
 }
 assert(full>5,mode+' wurde an der Grenze geprüft')
}
// gesperrter Speicher
wipe();blocked=true;const g=memory();assert.equal(apply(text,'replace'),false);assert.equal(memory(),g);blocked=false

// Ergänzen: Blatt bleibt, weiterer Stand, keine Doppelten, mehrfach ausführbar
wipe()
t(`state.title='Gerät B';state.blocks=[mathblock('x+1=2')];state.custom=[${JSON.stringify(task)},{...${JSON.stringify(task)},title:'Nur hier'}];state.records=[{topic:'Brüche',event:0},{topic:'Potenzen',event:2}];save()
wayUpdate('eq-zwei-wege-klammer',x=>{x.found=true})
txtUpdate(txtTasks[0].id,x=>{x.marks=[0,1,2];x.step=3;x.model=0})
txtUpdate(txtTasks[1].id,x=>{x.marks=[0]})`)
const blocks=t('JSON.stringify(state.blocks)')
assert.equal(apply(text,'merge'),true)
assert.equal(t('JSON.stringify(state.blocks)'),blocks);assert.equal(j('state.title'),'Gerät B')
assert.deepEqual(j('state.custom').map(a=>a.title),['Eigene','Nur hier'])
assert.deepEqual(j('state.records').map(r=>r.topic+r.event).sort(),['Brüche0','Brüche0','Potenzen2','Terme1'])
assert.equal(t("wayEntry('eq-zwei-wege-klammer').solved"),true);assert.equal(t("wayEntry('eq-zwei-wege-klammer').found"),true)
assert.equal(t('txtEntry(txtTasks[0].id).step'),3,'eigener weiterer Stand bleibt');assert.equal(t('txtStatus(txtTasks[1].id)'),'begonnen')
const once=stored(),n=writes;assert.equal(apply(text,'merge'),true);assert.equal(apply(text,'merge'),true);assert.deepEqual(stored(),once,'zweimal ergänzen verdoppelt nichts')
// gleicher Stand: das eigene Gerät bleibt; gelöst zählt vor begonnen
t("wayUpdate('eq-zwei-wege-klammer',x=>{x.ways=[{kinds:['mein'],lines:[{e:parse('x=1'),why:'Start'}]}]})");apply(text,'merge')
assert.deepEqual(j("wayEntry('eq-zwei-wege-klammer').ways[0].kinds"),['mein'])
const solved=structuredClone(file),id=t('txtTasks[1].id');solved.textaufgaben[id]={step:1,solved:true,marks:[],draft:{}}
apply(JSON.stringify(solved),'merge');assert.equal(t('txtStatus(txtTasks[1].id)'),'gelöst');assert.deepEqual(j('txtEntry(txtTasks[1].id).marks'),[0],'begonnener Stand bleibt erhalten')
// Ergänzen lässt das Rückgängig am Blatt den ergänzten Fortschritt nicht zurücknehmen
wipe();t("checkpoint();state.blocks=[mathblock('x+1=2')];save()");apply(text,'merge');t('restore(undo,redo)')
assert.equal(j('state.blocks').length,0);assert.equal(j('state.custom').length,1);assert.equal(j('state.records').length,3)
// Lernspuren bei 500 Einträgen: eigene bleiben, zweites Ergänzen ändert nichts
wipe();t("state.records=Array.from({length:499},()=>({topic:'eigen',event:0}));save()");apply(text,'merge')
assert.equal(j('state.records').length,500);assert.equal(j("state.records.filter(r=>r.topic==='eigen').length"),499)
const full=t('JSON.stringify(state.records)');apply(text,'merge');assert.equal(t('JSON.stringify(state.records)'),full)

// Alte Blatt-Datei aus „Speichern“ wird erkannt
fill();const old=t('JSON.stringify(state,null,2)')
assert.equal(read(old).art,'blatt');assert.equal(read(old).x.blocks.length,5)
assert.throws(()=>read('{"blocks":[{"kind":"math","x":0,"y":0}]}'))
console.log('sicherung: PASS')
