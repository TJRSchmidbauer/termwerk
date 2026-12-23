const fs=require('fs'),vm=require('vm'),assert=require('assert'),{spawn}=require('child_process')
const PARTS=4,only=process.argv[2]==='ablauf',part=only||process.argv[2]===undefined?null:+process.argv[2]
const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
const store=new Map();let elements={};const fake=(sel)=>elements[sel]??=( {scrollIntoView(){},remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
let signs=[]
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{store.set(k,String(v))}},document:{head:{append(){}},querySelector:fake,querySelectorAll:s=>s==='[data-sign]'?signs:[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
// Meldungen mitschreiben, ohne die Lernspur-Kette zu umgehen: nur der Toast wird gelesen
t("render=()=>{};save=()=>{};closeModal=()=>{};openModal=(title,desc,html,ok)=>{ok&&ok()};state.settings.autoFlip=true;state.settings.fast=false")
const toast=()=>fake('#toast').textContent,hush=()=>{fake('#toast').textContent=''}

// Befehlsfolge je Musterweg; bei der Fehlersuche ab der letzten richtigen Zeile
const commands={
 'eq-zwei-wege-klammer':[['div 4','add 3'],['add 12','div 4']],
 'eq-zwei-wege-halbe-drittel':[['mul 6','sub 2x','add 6'],['add 1','sub x/3','mul 6']],
 'terms-zwei-wege-gemeinsamer-faktor':[[],[]],
 'percent-zwei-wege-gutschein':[['div 0.8','add 10'],['add 8','div 0.8']],
 'eq-gesperrt-teilen':[['mul 1/5','sub 2']],
 'eq-gesperrt-subtrahieren':[['add 3x','div 5']],
 'eq-gesperrt-ausmultiplizieren':[['div 6','add 1','div 2']],
 'eq-fehler-minus-vor-klammer':[['add x','sub 2','div 4']],
 'eq-fehler-zahl-wegschaffen':[['add 5','div 4']],
 'terms-fehler-halb-ausmultipliziert':[[]],
 'frac-zwei-wege-nenner':[['mul x-2','add 6','div 3'],['div 3','mul x-2','add 2']],
 'inequality-zwei-wege-negativer-faktor':[['sub 8','div -2'],['div -2','add 4']],
 'rational-gesperrt-ausmultiplizieren':[['add 3','mul x+1','div 3','sub 1']],
 'inequality-gesperrt-addieren':[['sub x','sub 7','div -4']],
 'inequality-gesperrt-subtrahieren':[['add 5x','add 1','div 3']],
 'frac-fehler-rechte-seite':[['mul 3x','sub x','div 2']],
 'inequality-fehler-zeichen':[['div -6']],
 'quad-zwei-wege-reinquadratisch':[['add 18','div 2'],['div 2','add 9']],
 'quad-gesperrt-teilen':[['add 100','mul 1/4']],
 'root-gesperrt-ausmultiplizieren':[['div sqrt(6)','add 2']],
 'quad-gesperrt-klammer':[['div 3','add 1']],
 'quad-fehler-binom-mittelglied':[['sub x^2','sub 16','div 8']],
 'root-fehler-summe-unter-wurzel':[[]],
 'quad-fehler-wurzel-gliedweise':[['sub 9']]
}

// Sonderzüge, die nur ein bestimmter Musterweg braucht (Nummer des Wegs ab 0)
const extra={'terms-zwei-wege-gemeinsamer-faktor':{1:'^Ausklam'},'frac-zwei-wege-nenner':{1:'^\\d+·\\d+$'}}

// Vergleich mit den Zeilen des Musterwegs: nur die Reihenfolge von Summanden und Faktoren ist egal
// Nur überflüssige Klammern (nach Plus) fallen weg, Minusklammern bleiben. Gleiche Schreibweise heißt dabei auch: x/6 und 1/6·x, -(4x) und -4·x
t(`var summands=(a,sg)=>{const y=un(a);if(sg>0&&y.t==='add')return [...summands(y.a,1),...summands(y.b,1)];if(sg>0&&y.t==='sub')return [...summands(y.a,1),...summands(y.b,-1)];return [{a,sg}]}
var tk=a=>{a=un(a);if(!a)return '';
 if(['add','sub'].includes(a.t))return '('+summands(a,1).map(x=>{const s=tk(x.a),m=s.startsWith('-');return (x.sg<0!==m?'-':'+')+(m?s.slice(1):s)}).sort().join(' ')+')'
 let sg=1;const fs=[],collect=a=>{a=un(a)
  if(a.t==='neg'){sg=-sg;collect(a.a)}
  else if(a.t==='mul'){collect(a.a);collect(a.b)}
  else if(a.t==='div'&&num(a.b)&&num(a.b).n&&!['add','sub'].includes(un(a.a).t)){const n=num(a.b);collect(a.a);collect(N(n.d,n.n))}
  else if(a.t==='n'){if(a.n<0)sg=-sg;if(Math.abs(a.n)!==a.d)fs.push(Math.abs(a.n)+'/'+a.d)}
  else fs.push(a.t==='v'?a.v:['add','sub'].includes(a.t)?tk(a):a.t+'{'+tk(a.a)+(a.b?','+tk(a.b):'')+'}')}
 collect(a)
 return (sg<0?'-':'')+(fs.length>1?'['+fs.sort().join('*')+']':fs[0]||'1/1')}
var tkey=e=>tk(e.l)+(e.r||'')+(e.r?tk(e.h):'')
var tmatch=(e,to)=>tkey(e)===tkey(to)||to.r==='='&&e.r==='='&&tkey({r:'=',l:e.h,h:e.l})===tkey(to)
var tpaths=e=>{const out=[],walk=(a,p)=>{if(!a)return;out.push(p);walk(a.a,p+'a');walk(a.b,p+'b')};walk(e.l,'l');if(e.r)walk(e.h,'h');return out}
// Blattschritte, die an diesem Term möglich sind; „last“: nach der letzten Zeile nur Berechnen und Zusammenziehen
var tmoves=(e,last,extra)=>{const out=[]
 for(const p of tpaths(e)){
  let ops=[];try{ops=operations(e,p)}catch{}
  ops.forEach((o,i)=>{if(o.e&&(last?/^Berechnen/:/^(Berechnen|Ausmultipl|Doppelbruch)/).test(o.label)||!last&&extra&&new RegExp(extra).test(o.label))out.push(['op',p,i,o.label])})
  const a=get(e,p);let units=[];try{if(['add','sub'].includes(a.t))units=wholeTermsWithPaths(a,p);else if(a.t==='mul')units=factors10(a,p)}catch{}
  for(const u of units)for(const v of units)if(u!==v)out.push(['drag',u.p,v.p])
  if(a.t==='div')try{for(const u of fractionFactors10(a.a,p+'a'))for(const v of fractionFactors10(a.b,p+'b'))if(eq(un(u.a),un(v.a)))out.push(['drag',u.p,v.p])}catch{}
 }
 return out}
// Ein Zug auf dem echten Block; liefert die neuen Schritte oder null
var tapply=(b,steps,m)=>{b.steps=steps.slice();state.blocks=[b];active=b.id;undo=[];redo=[]
 try{
  if(m[0]==='op'){selected={id:b.id,path:m[1]};runOp(m[2])}
  else if(m[0]==='drag')tryDrop({id:b.id,path:m[1]},{id:b.id,path:m[2],zone10:'center'})
  else if(m[0]==='root')rootCases(b)
  else both(b,m[1],parse(m[2]).l)
 }catch{}
 return b.steps.length>steps.length?b.steps:null}`)

t(`var troute=(id,lines,cmds,extra)=>{
 const task=wayTask(id),b=wayBlock(task,lines[0]),goals=lines.slice(1).map(s=>parse(s))
 const start=b.steps
 const queue=[{steps:start,g:0,c:0,moves:[]}],seen=new Set
 let count=0
 while(queue.length){
  // zuerst die Stände, die am weitesten sind, dann die kurzen
  let best=0;for(let i=1;i<queue.length;i++)if(queue[i].rank<queue[best].rank)best=i
  const s=queue.splice(best,1)[0]
  if(++count>1500)return {error:'Suchgrenze erreicht bei Zeile '+s.g}
  const e=last({steps:s.steps}).e,done=s.g===goals.length&&s.c===cmds.length
  if(done&&waySolved(task,e))return {moves:s.moves,steps:s.steps}
  const list=tmoves(e,done,extra)
  if(s.c<cmds.length){const i=cmds[s.c].indexOf(' ');list.push(['cmd',cmds[s.c].slice(0,i),cmds[s.c].slice(i+1)])}
  if(s.g<goals.length&&/±/.test(lines[s.g+1]))list.push(['root'])
  for(const m of list){
   const steps=tapply(b,s.steps,m);if(!steps)continue
   const now=last(b).e
   let g=s.g,c=s.c+(m[0]==='cmd'?1:0)
   if(g<goals.length&&(/±/.test(lines[g+1])?m[0]==='root':tmatch(now,goals[g])))g++
   const key=g+' '+c+' '+estr(now);if(seen.has(key))continue;seen.add(key)
   queue.push({steps,g,c,moves:[...s.moves,m],rank:-g*1000+estr(now).length+s.moves.length})
  }
 }
 return {error:'nicht erreichbar; weitester Stand: '+Math.max(0,...[...seen].map(k=>+k.split(' ')[0]))+' von '+goals.length+' Zeilen'}
}`)

const tasks=JSON.parse(t('JSON.stringify(wayTasks)'))
function routes(){
 let failed=0
 tasks.forEach((q,i)=>{
  if(i%PARTS!==part)return
  const list=(q.routes||[[q.lines[q.wrongIndex-1],...q.correction]])
  const kinds=list.map((lines,w)=>{
   const r=JSON.parse(t(`(()=>{const r=troute(${JSON.stringify(q.id)},${JSON.stringify(lines)},${JSON.stringify(commands[q.id][w])},${JSON.stringify(extra[q.id]?.[w]||'')});return JSON.stringify(r.error?r:{moves:r.moves,text:r.steps.map(s=>estr(s.e)),kinds:wayKinds(r.steps),solved:waySolved(wayTask(${JSON.stringify(q.id)}),last(r).e),fast:state.settings.fast})})()`))
   if(r.error||!r.solved||r.fast){failed++;console.log('OFFEN',q.id,w+1,r.error||'nicht gelöst');return null}
   console.log('ok',q.id,w+1,r.text.join('  →  '),'  ['+r.moves.map(m=>m[0]==='cmd'?m[1]+' '+m[2]:m[0]==='op'?m[3]:m[0]==='drag'?'Ziehen':'Wurzelfälle').join(', ')+']',JSON.stringify(r.kinds))
   return r.kinds
  })
  if(q.format==='zwei-wege'&&kinds.every(Boolean)&&!t(`wayDifferent(${JSON.stringify(kinds[0])},${JSON.stringify(kinds[1])})`)){failed++;console.log('GLEICHER WEG',q.id,JSON.stringify(kinds))}
 })
 process.exitCode=failed?1:0
}

// Umgehungssuche: zwei Züge tief über alles, was die Bedienung anbietet, mit und ohne „schnell rechnen“
t(`var tnegative=a=>{const n=num(a);if(n)return n.n<0;const p=poly(a);return !!p&&Object.values(p).some(c=>c.n<0)}
// Wurzeln als Unbekannte, damit auch sqrt(6)·x vergleichbar ist
var tconst=a=>!a?a:a.t==='sqrt'&&is(un(a.a),'n')?V('r'):a.a?a.b?B(a.t,tconst(a.a),tconst(a.b)):U(a.t,tconst(a.a)):a
var tpoly=a=>poly(tconst(a))
var tfactors=(a,out=[])=>{if(!a)return out;if(a.t==='mul')for(const f of factors(a))if(['add','sub'].includes(f.t)&&/"v"/.test(JSON.stringify(f)))out.push(f);tfactors(a.a,out);tfactors(a.b,out);return out}
var tkeeps=(a,p)=>!!a&&(peq(tpoly(a),p)||tkeeps(a.a,p)||tkeeps(a.b,p))
var tlost=(x,y)=>{const p=tpoly(x),q=tpoly(y);return !!p&&!!q&&peq(p,q)&&Object.keys(q).some(k=>k.includes('x'))&&tfactors(x).some(f=>!tkeeps(y,tpoly(f)))}
var tbroken=(task,before,steps)=>{const e=steps.at(-1).e
 // gegen den Stand vor dem Zug und gegen die Aufgabenstellung selbst
 if(task.locked==='expand')return ['l','h'].some(k=>tlost(before.at(-1).e[k],e[k])||estr(before[0].e)===estr(parse(task.start))&&tlost(before[0].e[k],e[k]))
 return steps.slice(1).some(s=>{const c=s.command9;return !!c&&(c.op===task.locked||(c.op==='add'&&task.locked==='sub'||c.op==='sub'&&task.locked==='add')&&tnegative(c.a))})}
var tevery=e=>{const paths=tpaths(e),out=[]
 for(const p of paths){let ops=[];try{ops=operations(e,p)}catch{}ops.forEach((o,i)=>{if(o.e)out.push(['op',p,i,o.label])})}
 for(const s of paths){
  for(const d of paths)if(s!==d)for(const z of ['center','before','after'])out.push(['drop',s,{path:d,side:d[0],zone10:z}])
  if(e.r){const side=s[0]==='l'?'h':'l';out.push(['drop',s,{rel:true,side}],['drop',s,{side}],['across',s,side])}
 }
 return out}
var tdo=(b,steps,m)=>{b.steps=steps.slice();state.blocks=[b];active=b.id;undo=[];redo=[];selected=null;tapSource=null
 try{
  if(m[0]==='op'){selected={id:b.id,path:m[1]};runOp(m[2])}
  else if(m[0]==='drop')tryDrop({id:b.id,path:m[1]},{id:b.id,...m[2]})
  else if(m[0]==='across')across(b,m[1],m[2])
  else detourData(b,m[1])[m[2]].run()
 }catch{}
 return b.steps.length>steps.length?b.steps:null}
var tsweep=(id,starts)=>{const task=wayTask(id);let moves=0;const broken=[]
 for(const fast of [false,true])for(const start of starts){
  state.settings.fast=fast
  const b=wayBlock(task,start),seen=new Set
  let level=[b.steps]
  for(let depth=0;depth<2;depth++){const next=[]
   for(const steps of level){
    const e=steps.at(-1).e,list=tevery(e)
    for(const p of tpaths(e)){b.steps=steps.slice();state.blocks=[b];let n=0;try{n=detourData(b,p).length}catch{}for(let i=0;i<n;i++)list.push(['detour',p,i])}
    for(const m of list){
     const now=tdo(b,steps,m);moves++;if(!now)continue
     if(tbroken(task,steps.slice(),now)){if(broken.length<3)broken.push((fast?'schnell ':'')+now.map(s=>estr(s.e)).join('  →  ')+' ['+m.join(' ')+']');continue}
     const key=estr(now.at(-1).e);if(!seen.has(key)){seen.add(key);next.push(now)}
    }
   }
   level=next
  }
 }
 state.settings.fast=false
 return {moves,broken}}`)
// Zusätzliche Ausgangsstände, bei denen früher eine Umgehung offen war
const more={'eq-gesperrt-subtrahieren':['-20+3x=-2x'],'eq-gesperrt-ausmultiplizieren':['6(2x-1)+6=36'],'quad-gesperrt-klammer':['3(x^2-1)+3=48'],'rational-gesperrt-ausmultiplizieren':['3(x+1)+3=15'],'root-gesperrt-ausmultiplizieren':['sqrt(6)(x-2)+sqrt(6)=4sqrt(6)']}
function sweeps(){
 let failed=0
 tasks.filter(q=>q.format==='einschraenkung').forEach((q,i)=>{
  if(i%PARTS!==part)return
  const r=JSON.parse(t(`JSON.stringify(tsweep('${q.id}',${JSON.stringify([q.start,...more[q.id]||[]])}))`))
  if(r.broken.length){failed++;console.log('UMGANGEN',q.id,'\n  '+r.broken.join('\n  '))}
  else console.log('dicht',q.id,r.moves,'Züge')
 })
 return failed
}

function locks(){
 const text={div:'Gesperrt: Teilen. Du darfst mit dem Kehrbruch malnehmen.',sub:'Gesperrt: Subtrahieren. Was lässt sich durch Addieren erreichen?',add:'Gesperrt: Addieren. Was lässt sich durch Subtrahieren erreichen?',expand:'Gesperrt: Ausmultiplizieren. Lass die Klammer stehen.'}
 const block=(id,start)=>t(`var b=wayBlock(wayTask('${id}')${start?`,'${start}'`:''});state.blocks=[b];active=b.id;selected=null`)
 const length=()=>t('b.steps.length')
 // Fehler dürfen geworfen oder als Meldung gezeigt werden
 const message=code=>{hush();try{t(code)}catch(e){return e.message}return toast()}
 const blocked=(id,code,start)=>{block(id,start);const lock=tasks.find(q=>q.id===id).locked;assert.equal(message(code),text[lock],id+' '+code);assert.equal(length(),1,id+' '+code)}
 const free=(id,code,start)=>{block(id,start);const m=message(code);assert.equal(length(),2,id+' '+code+' '+m)}

 assert.deepEqual(JSON.parse(t("JSON.stringify(wayBlock(wayTask('eq-gesperrt-teilen')).assignment)")),{title:'Ohne Teilen',help:'Welche andere Rechenart kann einen Faktor rückgängig machen?',allowed:['add','sub','mul','reduce'],way:'eq-gesperrt-teilen'})
 assert.equal(t("wayBlock(wayTask('eq-gesperrt-ausmultiplizieren')).assignment.allowed.length"),5)
 assert.equal(t("estr(wayBlock(wayTask('eq-fehler-zahl-wegschaffen'),parse('4x-5=11')).steps[0].e)"),'4·x - 5 = 11')

 blocked('eq-gesperrt-teilen',"both(b,'div',N(5))")
 blocked('eq-gesperrt-subtrahieren',"both(b,'sub',parse('2x').l)")
 blocked('eq-gesperrt-subtrahieren',"both(b,'add',parse('-2x').l)")
 blocked('eq-gesperrt-subtrahieren',"both(b,'add',U('group',N(-2)))")
 blocked('inequality-gesperrt-addieren',"both(b,'sub',parse('-3x').l)")
 blocked('inequality-gesperrt-addieren',"both(b,'add',parse('3x').l)")
 blocked('eq-gesperrt-ausmultiplizieren',"change(b,parse('12x-6=30'),'Ausmultiplizieren / zerlegen')")
 blocked('eq-gesperrt-teilen',"tryDrop({id:b.id,path:'la'},{id:b.id,rel:true,side:'h'})")
 blocked('rational-gesperrt-ausmultiplizieren',"change(b,parse('3x+3=12'),'x')",'3(x+1)=12')
 // Über das Menü, auf der rechten Seite und mit „schnell rechnen“
 const run=(path,label)=>`selected={id:b.id,path:'${path}'};runOp(operations(last(b).e,'${path}').findIndex(o=>o.label.startsWith('${label}')))`
 blocked('eq-gesperrt-ausmultiplizieren',run('l','Ausmultiplizieren'))
 blocked('quad-gesperrt-klammer',run('l','Ausmultiplizieren'))
 blocked('root-gesperrt-ausmultiplizieren',run('l','Ausmultiplizieren'))
 blocked('eq-gesperrt-ausmultiplizieren',run('h','Ausmultiplizieren'),'30=6(2x-1)')
 // Umweg: erst als Summe gleicher Klammern schreiben, dann zusammenfassen
 blocked('eq-gesperrt-ausmultiplizieren',run('l','Als Summe schreiben'))

 // Umweg: erst eine Zahl in der Klammer zerlegen, dann ausmultiplizieren
 for(const [id,start,next] of [['eq-gesperrt-ausmultiplizieren','6(2x-(2-1))=30','6*2x-6(2-1)=30'],['eq-gesperrt-ausmultiplizieren','6((1+1)x-1)=30','6(1+1)x-6*1=30'],['quad-gesperrt-klammer','3((0-1)+x^2)=45','3(0-1)+3x^2=45'],['root-gesperrt-ausmultiplizieren','sqrt(6)(x-(3-1))=3sqrt(6)','sqrt(6)x-sqrt(6)(3-1)=3sqrt(6)']])
  blocked(id,`change(b,parse('${next}'),'x')`,start)

 // Auch wenn die Klammer in der Summe ohne Klammerzeichen steht (nach „Als Summe schreiben“)
 block('quad-gesperrt-klammer')
 t("var tq=U('group',parse('x^2-1').l).a;b.steps=[{e:{r:'=',l:B('mul',N(3),tq),h:N(45)},why:'Start'}]")
 assert.equal(message(run('l','Als Summe schreiben')),text.expand);assert.equal(length(),1)

 free('eq-gesperrt-teilen',"both(b,'mul',parse('1/5').l)")
 free('eq-gesperrt-teilen',"both(b,'sub',N(2))")
 free('eq-gesperrt-subtrahieren',"both(b,'add',parse('3x').l)")
 free('inequality-gesperrt-addieren',"both(b,'sub',parse('x').l)")
 free('inequality-gesperrt-addieren',"both(b,'div',N(-1))")
 free('eq-gesperrt-ausmultiplizieren',"state.settings.fast=true;both(b,'div',N(6))")
 assert.equal(t('state.settings.fast'),true)
 free('eq-gesperrt-ausmultiplizieren',"both(b,'add',N(6))")
 assert.equal(t('estr(last(b).e)'),'6·(2·x - 1) + 6 = 30 + 6')
 // Durch den Faktor teilen und kürzen bleibt frei
 free('quad-gesperrt-klammer',run('l','Berechnen'),'3(x^2-1)/3=45/3')
 free('root-gesperrt-ausmultiplizieren',"both(b,'div',parse('sqrt(6)').l)")

 // Vorschau: gesperrte Befehle sind kein Ziel, nichts stürzt ab
 t('state.settings.fast=false')
 const preview=(id,op,a)=>{block(id);return t(`preview9({id:b.id},'${op}',parse('${a}').l)`)}
 assert.equal(preview('eq-gesperrt-teilen','div','5'),undefined)
 assert.equal(preview('eq-gesperrt-subtrahieren','add','-2x'),undefined)
 assert.equal(preview('inequality-gesperrt-addieren','sub','-3x'),undefined)
 assert(preview('eq-gesperrt-teilen','mul','1/5'))
 t('state.settings.fast=true')
 assert.equal(preview('eq-gesperrt-ausmultiplizieren','div','6'),'| : 6  →  6·(2·x - 1)/6 = 30/6')
 assert.equal(t('state.settings.fast'),true)
 t('state.settings.fast=false')
 block('eq-gesperrt-ausmultiplizieren')
 t("globalThis.twPreview=true");t(run('l','Als Summe schreiben'));t("globalThis.twPreview=false")
 // Ziehvorschau auf die Gegenseite (snap): Gesperrtes wird nicht angekündigt, Erlaubtes schon
 const hover=(id,path,start)=>{block(id,start);return t(`(()=>{const d={id:b.id,path:'${path}',ghost:{textContent:''}};const tgt={dataset:{},hasAttribute:a=>a==='data-rel',classList:{add(){},remove(){}},closest:s=>s==='.current'?{}:s==='.block'?{dataset:{id:b.id}}:s==='[data-side]'?{dataset:{side:'h'}}:null};globalThis.twPreview=true;try{snap(d,tgt)}finally{globalThis.twPreview=false}return d.ghost.textContent})()`)}
 assert(!hover('eq-gesperrt-teilen','la').startsWith('→'),hover('eq-gesperrt-teilen','la'))
 assert(!hover('eq-gesperrt-subtrahieren','h').startsWith('→'),hover('eq-gesperrt-subtrahieren','h'))
 assert(hover('eq-gesperrt-subtrahieren','lb').startsWith('→'))
 assert(!hover('inequality-gesperrt-addieren','lb').startsWith('→'),hover('inequality-gesperrt-addieren','lb'))
 assert(hover('eq-gesperrt-teilen','lb','x+5=7').startsWith('→'))
 assert.equal(length(),1)
 // Das Auswahlmenü bietet nichts Gesperrtes an
 for(const [id,path] of [['eq-gesperrt-teilen','laa'],['eq-gesperrt-subtrahieren','lb'],['inequality-gesperrt-addieren','lbb']]){
  block(id)
  const ops=JSON.parse(t(`JSON.stringify(detourData(b,'${path}').map(c=>[c.op,str(c.part)]))`))
  assert(ops.every(([op,a])=>!t(`wayForbids(b,'${op}',parse('${a}').l)`)),id+' '+JSON.stringify(ops))
 }
 assert.equal(t('both===detourBoth'),true)

 // Keine Fehlerspur für gesperrte Schritte, „schnell rechnen“ bleibt wie vorher
 for(const fast of [false,true]){
  t(`state.settings.fast=${fast};view='board'`)
  for(const [id,code] of [['eq-gesperrt-teilen',"both(b,'div',N(5))"],['eq-gesperrt-ausmultiplizieren',"change(b,parse('12x-6=30'),'Ausmultiplizieren / zerlegen')"]]){
   block(id);const n=t('twRecords().filter(r=>r.event===1).length')
   hush();t(`attempt(()=>${code})`)
   assert(toast().startsWith('Gesperrt:'),toast())
   assert.equal(t('twRecords().filter(r=>r.event===1).length'),n,id)
   assert.equal(t('state.settings.fast'),fast)
   // andere Fehler werden weiter gezählt
   t("msg('Etwas anderes',true)");assert.equal(t('twRecords().filter(r=>r.event===1).length'),n+1)
  }
 }
 // Zeichenauswahl ohne autoFlip: auch nach dem Klick ohne „schnell rechnen“
 t("state.settings.autoFlip=false;state.settings.fast=true")
 signs=[{dataset:{sign:'>'},onclick:null}]
 block('inequality-zwei-wege-negativer-faktor')
 t("var tsign=openModal;openModal=()=>{};both(b,'div',N(-2));openModal=tsign")
 assert.equal(length(),1);signs[0].onclick()
 assert.equal(t('estr(last(b).e)'),'-2·(x - 4)/-2 > 6/-2')
 assert.equal(t('state.settings.fast'),true)
 signs=[];t("state.settings.autoFlip=true;state.settings.fast=false")

 // Plus- und Minusklammern weglassen ist kein Ausmultiplizieren, auch bei gesperrtem Ausmultiplizieren
 free('eq-gesperrt-ausmultiplizieren',run('l','Ausmultiplizieren'),'6(2x-1)-(x+2)=30')
 assert.equal(t('estr(last(b).e)'),'6·(2·x - 1) - x - 2 = 30')
 free('quad-gesperrt-klammer',run('lba','Ausmultiplizieren'),'3((x^2+1)-(x-2))=45')
 blocked('eq-gesperrt-ausmultiplizieren',run('la','Ausmultiplizieren'),'6(2x-1)-(x+2)=30')

 // Antippen von Klammer oder Minus (Zeile „up“): derselbe Schritt wie im Menü
 const tap=(start,path)=>{t(`var b=mathblock('${start}');state.blocks=[b];active=b.id;selected=null;tapSource=null;drag={type:'math',id:b.id,path:'${path}',op:true,el:{dataset:{},classList:{remove(){}}}};wire();window.onpointerup({})`);return t('estr(last(b).e)')}
 assert.equal(tap('10-(x-4)=3x+2','lb'),'10 - x + 4 = 3·x + 2')
 assert.equal(tap('10-(x-4)=3x+2','l'),'10 - x + 4 = 3·x + 2')
 assert.equal(tap('-(x-4)=1','la'),'-x + 4 = 1')
 assert.equal(tap('-(x-4)=1','l'),'-x + 4 = 1')
 assert.equal(tap('3x-(x-2)+5=1','lab'),'3·x - x + 2 + 5 = 1')
 assert.equal(tap('x+(2x-3)=1','lb'),'x + 2·x - 3 = 1')
 assert.equal(tap('(x-4)=1','l'),'x - 4 = 1')
 assert.equal(tap('3(x-4)=1','lb'),'3·x - 3·4 = 1')
 // Menü am ganzen Ausdruck
 t("var b=mathblock('14x+35-(7x+7)');state.blocks=[b];active=b.id;"+run('l','Ausmultiplizieren'))
 assert.equal(t('estr(last(b).e)'),'14·x + 35 - 7·x - 7')

 // Plus eine Summe mit Minus ist auch Subtrahieren, Minus eine solche Summe auch Addieren
 for(const [id,op] of [['eq-gesperrt-subtrahieren','add'],['inequality-gesperrt-subtrahieren','add'],['inequality-gesperrt-addieren','sub']])
  for(const a of ['-2x-3','-(2x+3)','(20-3x)*(-1)','3x-20'])blocked(id,`both(b,'${op}',parse('${a}').l)`)
 // über den Dialog, die Vorschau und das Auswahlmenü
 for(const a of ['-2x-3','3x-20']){
  block('eq-gesperrt-subtrahieren');fake('#entry').value=a;assert.equal(message("bothDialog('add');attempt(()=>{})"),text.sub,a);assert.equal(length(),1,a)
  assert.equal(preview('eq-gesperrt-subtrahieren','add',a),undefined,a)
  assert.equal(preview('inequality-gesperrt-addieren','sub',a),undefined,a)
 }
 free('eq-gesperrt-subtrahieren',"both(b,'add',parse('3x+20').l)")
 free('inequality-gesperrt-addieren',"both(b,'sub',parse('x+7').l)")
 block('eq-gesperrt-subtrahieren')
 t("both(b,'mul',N(-1))")
 assert(JSON.parse(t("JSON.stringify(tpaths(last(b).e).flatMap(p=>detourData(b,p)).filter(c=>c.op==='add').map(c=>str(c.part)))")).every(a=>!t(`wayNegative(parse('${a}').l)`)))

 // „Zusammenfassen (gesamt)“ bei „schnell rechnen“ darf die Klammer nicht verschlucken
 t('state.settings.fast=true')
 const total=(path)=>run(path,'Zusammenfassen (gesamt)')
 blocked('eq-gesperrt-ausmultiplizieren',total('l'),'6(2x-1)+6=36')
 blocked('quad-gesperrt-klammer',total('l'),'3(x^2-1)+3=48')
 blocked('eq-gesperrt-ausmultiplizieren',"change(b,parse('12x=36'),'x')",'6(2x-1)+6=36')
 free('eq-gesperrt-ausmultiplizieren',run('l','Berechnen'),'6(2x-1)/6=30/6')
 // Kürzen bleibt frei
 free('eq-gesperrt-ausmultiplizieren',"change(b,parse('2x-1=5'),'x')",'6(2x-1)/6=5')
 free('root-gesperrt-ausmultiplizieren',run('l','Berechnen'),'sqrt(6)(x-2)/sqrt(6)=3')
 free('rational-gesperrt-ausmultiplizieren',"change(b,parse('12=3(x+1)'),'x')",'12/(x+1)*(x+1)=3(x+1)')
 free('eq-gesperrt-ausmultiplizieren',"change(b,parse('0=30'),'x')",'3(x+1)-3(x+1)=30')
 t('state.settings.fast=false')
 assert.equal(t("wayKind(parse('6(2x-1)+6=36'),parse('12x=36'),{})"),'K')

 // Unbekannte Aufgabe: keine Sperre, kein Fehler, keine Zielanzeige
 t("var b=mathblock('5(x+2)=45');b.assignment={title:'Alt',help:'h',allowed:['add','sub','mul','div','reduce'],way:'gibt-es-nicht'};state.blocks=[b];active=b.id")
 hush();t("both(b,'div',N(5))");assert.equal(length(),2);assert(!toast().startsWith('Gesperrt'))
 t("change(b,parse('5x+10=45'),'x')");assert.equal(length(),3)
 assert(!/Ziel/.test(t('blockHTML(b)')))
 // Rechenwege-Block: keine Zielanzeige
 block('eq-gesperrt-teilen');assert(!/Ziel/.test(t('blockHTML(b)')));assert(t('blockHTML(b)').includes('Ohne Teilen'))

 // Lehrkraft-Aufgabe: wie bisher
 t("var b=mathblock('2x+1=5');b.assignment={title:'T',help:'H',goal:'x=2',allowed:['sub','div','reduce']};state.blocks=[b];active=b.id")
 assert(t('blockHTML(b)').includes('<div class="hint"><b>T</b> · Ziel x=2<details><summary>Hinweis</summary>H</details></div></article>'))
 assert.equal(message("both(b,'add',N(1))"),'Diese Operation ist für die Aufgabe gesperrt.')
 t("both(b,'sub',N(1));change(b,parse('2x=4'),'x');both(b,'div',N(2))");hush();t("change(b,parse('x=2'),'x')")
 assert.equal(toast(),'Ziel erreicht! Erkläre deinen Lösungsweg.')
 assert(t('blockHTML(b)').includes('<b>T</b> · Ziel erreicht<details>'))
 // Lehrkraft-Aufgabe darf ausmultiplizieren und behält „schnell rechnen“
 t("var b=mathblock('6(2x-1)=30');b.assignment={title:'T',help:'H',goal:'x=3',allowed:['add','sub','mul','div','reduce']};state.blocks=[b];state.settings.fast=true;both(b,'add',parse('-6').l)")
 assert.equal(t('estr(last(b).e)'),'12·x - 12 = 24');t('state.settings.fast=false')
}

// Ablauf auf dem Blatt: starten, lösen, neu beginnen
function flow(){
 store.clear();t("wayMemory=null;state.blocks=[];state.progress={5:3};view='ways';undo=[];redo=[];state.settings.autoFlip=true;state.settings.fast=false")
 const status=id=>t(`wayStatus(wayTask('${id}'))`)
 const ways=id=>JSON.parse(t(`JSON.stringify(wayEntry('${id}').ways)`))
 const start=(id,e)=>{t(`wayStart('${id}'${e?`,'${e}'`:''})`);t('var b=find(active)')}
 const step=code=>{hush();t(code);return toast()}
 const line=s=>`change(b,parse('${s}'),'Berechnen')`
 const restart=()=>t('wayRestart(b.id);b=find(b.id)')
 const box=()=>t('blockHTML(b)')
 const first='Gelöst. Findest du noch einen anderen Weg?',same='Dieser Weg beginnt wie dein erster. Probiere einen anderen Anfang.',second='Zwei verschiedene Wege gefunden. Vergleiche sie.'
 const id='eq-zwei-wege-klammer'
 const teilen=()=>["both(b,'div',N(4))",line('x-3=7'),"both(b,'add',N(3))",line('x=10')].map(step).at(-1)
 const klammer=()=>[line('4x-12=28'),"both(b,'add',N(12))",line('4x=40'),"both(b,'div',N(4))",line('x=10')].map(step).at(-1)

 // Starten: ein Block, rückgängig zu machen, Ansicht Blatt
 start(id)
 assert.equal(t('view'),'board');assert.equal(t('state.blocks.length'),1);assert.equal(t('undo.length'),1);assert.equal(t('b.assignment.way'),id)
 assert(box().includes('Faktor vor der Klammer'));assert(box().includes('Löse die Gleichung auf zwei verschiedene Arten.'))
 assert(/Hilfe 1[\s\S]*<details><summary>Hilfe 2[\s\S]*<\/details><\/details>/.test(box()),box())
 assert(box().includes('Neu beginnen'));assert(!box().includes('Wege ansehen'));assert(!box().includes('<summary>Hinweis</summary>'));assert(!box().includes('Gesperrt'))
 assert.equal(box().split('</article>').length,2)

 // erster Weg
 assert.equal(teilen(),first);assert.equal(status(id),'1 Weg gefunden')
 assert(box().includes('1 Weg gefunden'));assert(box().includes(`wayOpen('${id}')`))
 const saved=ways(id)[0]
 assert.deepEqual(Object.keys(saved.lines[0]),['e','why']);assert.equal(saved.lines.length,5);assert(saved.kinds.length)

 // Rückgängig: Status bleibt, derselbe Weg zählt nicht und wird nicht getadelt
 t('restore(undo,redo);b=find(b.id)');assert.equal(status(id),'1 Weg gefunden');assert.equal(t('b.steps.length'),4)
 assert.equal(step(line('x=10')),first);assert.equal(ways(id).length,1)

 // gleicher Weg nach „Neu beginnen“
 restart();assert.equal(t('b.steps.length'),1);assert.equal(t('estr(last(b).e)'),'4·(x - 3) = 28')
 assert.equal(teilen(),same);assert.equal(status(id),'1 Weg gefunden');assert.equal(ways(id).length,1)
 // „Neu beginnen“ ist rückgängig zu machen
 restart();t('restore(undo,redo);b=find(b.id)');assert.equal(t('b.steps.length'),5)

 // zweiter Weg, danach nur noch „Gelöst.“
 restart();assert.equal(klammer(),second);assert.equal(status(id),'2 Wege gefunden');assert.equal(ways(id).length,2)
 restart();assert.equal(teilen(),'Gelöst.');assert.equal(ways(id).length,2)
 // Das Fenster zeigt beide Wege
 let shown;shown=JSON.parse(t(`(()=>{const o=openModal;let a;openModal=(...x)=>a=x;try{wayOpen('${id}')}finally{openModal=o}return JSON.stringify(a)})()`))
 assert(shown[2].includes('Weg 1')&&shown[2].includes('Weg 2'),shown[2]);assert.equal(shown[2].split('class="formula"').length-1,11)

 // Ein Schritt ohne Verifikation zählt nicht
 store.clear();start(id);step("both(b,'div',N(4))");step(line('x-3=7'));t('b.steps[1].warning=true');step("both(b,'add',N(3))");step(line('x=10'));assert.equal(status(id),'offen')

 // Einschränkung
 start('eq-gesperrt-teilen')
 assert(box().includes('Gesperrt: Teilen'));assert(box().includes(t("esc(wayTask('eq-gesperrt-teilen').lockNote)")))
 assert.equal(["both(b,'mul',parse('1/5').l)",line('x+2=9'),"both(b,'sub',N(2))",line('x=7')].map(step).at(-1),'Gelöst.')
 assert.equal(status('eq-gesperrt-teilen'),'gelöst');assert(!box().includes('Wege ansehen'))
 t('restore(undo,redo);b=find(b.id)');assert.equal(status('eq-gesperrt-teilen'),'gelöst')
 for(const [q,word] of [['eq-gesperrt-subtrahieren','Subtrahieren'],['inequality-gesperrt-addieren','Addieren'],['eq-gesperrt-ausmultiplizieren','Ausmultiplizieren']]){start(q);assert(box().includes('Gesperrt: '+word),q)}
 // Bedingung wird gezeigt
 start('frac-zwei-wege-nenner');assert(box().includes('x ≠ 2'))

 // Wurzelziehen über den Dialog meldet ebenfalls
 start('quad-zwei-wege-reinquadratisch');step("both(b,'add',N(18))");step(line('2x^2=18'));step("both(b,'div',N(2))");step(line('x^2=9'))
 assert.equal(step('rootCases(b)'),first,t('estr(last(b).e)'))
 // Zeichenauswahl ohne autoFlip: erst der Klick löst
 store.clear();t('state.settings.autoFlip=false')
 signs=[{dataset:{sign:'≥'},onclick:null}]
 start('inequality-gesperrt-addieren','-4x≤-12')
 t("var to=openModal;openModal=()=>{};both(b,'div',N(-4));openModal=to");assert.equal(status('inequality-gesperrt-addieren'),'offen')
 hush();signs[0].onclick();step(line('x≥3'));assert.equal(toast(),'Gelöst.');assert.equal(status('inequality-gesperrt-addieren'),'gelöst')
 signs=[];t('state.settings.autoFlip=true')

 // Fehlersuche: Startzeile des Blocks, „Neu beginnen“ kehrt dorthin zurück
 start('eq-fehler-zahl-wegschaffen','4x-5=11');step("both(b,'add',N(5))");restart();assert.equal(t('estr(last(b).e)'),'4·x - 5 = 11')
 step("both(b,'add',N(5))");step(line('4x=16'));step("both(b,'div',N(4))");assert.equal(step(line('x=4')),'Gelöst.')
 assert.equal(status('eq-fehler-zahl-wegschaffen'),'gelöst')
 // Abgezweigter Block: nach „Neu beginnen“ bleibt die Startzeile sichtbar
 start(id);step("both(b,'div',N(4))");step(line('x-3=7'));t('b=branch10(b.id,2)');restart()
 assert.equal(t('b.steps.length'),1);assert(!box().includes('data-fold10'))

 // unbekannte ID: nur Titel und Hilfe, kein fremder Text im onclick
 t("var b=mathblock('5(x+2)=45');b.assignment={title:'<b>Alt</b>',help:'<i>h</i>',allowed:['add','sub','mul','div','reduce'],way:\"'),alert(1)//\"};state.blocks=[b];active=b.id")
 assert(box().includes('&lt;b&gt;Alt&lt;/b&gt;'));assert(box().includes('&lt;i&gt;h&lt;/i&gt;'));assert(!box().includes('alert'));assert(!/way(Restart|Open)/.test(box()))
 t("b.assignment.way='gibt-es-nicht'");box();step("change(b,parse('5x+10=45'),'x')");assert.equal(t('b.steps.length'),2)
 t('wayRestart(b.id)');assert.equal(t('b.steps.length'),2);t("wayStart('gibt-es-nicht');wayOpen('gibt-es-nicht')")

 // Beschädigte Wege verwerfen nur ihren Eintrag
 const l={e:{r:'=',l:{t:'v',v:'x'},h:{t:'n',n:1,d:1}},why:'Start'},good={solved:true,found:false,ways:[{kinds:['K'],lines:[l]}]}
 for(const bad of [{kinds:[1],lines:[l]},{kinds:[],lines:[null]},{kinds:[],lines:['x=1']},{kinds:[],lines:[{why:'x'}]},{kinds:[],lines:[{e:{},why:'x'}]}]){
  store.set('termwerk-rechenwege-v1',JSON.stringify({v:1,tasks:{a:good,c:{solved:true,found:false,ways:[bad]}}}))
  assert.deepEqual(Object.keys(JSON.parse(t('JSON.stringify(wayLoad().tasks)'))),['a'],JSON.stringify(bad))
 }

 // Am Blatt nur mit Befehl und Antippen des Rechenzeichens (oder „Berechnen“), mit und ohne „schnell rechnen“
 const touch=path=>`drag={type:'math',id:b.id,path:'${path}',op:true,el:{dataset:{},classList:{remove(){}}}};wire();window.onpointerup({})`
 const solve=(q,fast,moves,end,kinds)=>{
  store.clear();t('wayMemory=null;state.blocks=[]');t(`state.settings.fast=${fast}`);start(q)
  for(const m of moves){const n=t('b.steps.length');step(m==='root'?'rootCases(b)':m.includes(' ')?`both(b,'${m.split(' ')[0]}',parse('${m.split(' ')[1]}').l)`:touch(m));assert.equal(t('b.steps.length'),n+1,q+' '+fast+' '+m+' | '+t('estr(last(b).e)')+' | '+toast())}
  assert.equal(t('estr(last(b).e)'),end,q);assert.equal(status(q),q.includes('zwei')?'1 Weg gefunden':'gelöst',q)
  assert.deepEqual(JSON.parse(t('JSON.stringify(wayKinds(b.steps))')),kinds,q+' '+fast)
 }
 for(const fast of [false,true]){
  solve('eq-gesperrt-teilen',fast,['mul 1/5','l','h','sub 2','l','h'],'x = 7',['B·','B+'])
  solve('quad-gesperrt-teilen',fast,['add 100','l','h','mul 1/4','l','h','root'],'x = ±5',['B+','B·','W'])
  solve('frac-zwei-wege-nenner',fast,['div 3','l','h','mul x-2','add 2','l','h'],'4 = x',['B·','B·','B+'])
 }
 t('state.settings.fast=false')
 // „Berechnen“ im Menü tut dasselbe
 start('eq-gesperrt-teilen');step("both(b,'mul',parse('1/5').l)");step("selected={id:b.id,path:'l'};runOp(operations(last(b).e,'l').findIndex(o=>o.label.startsWith('Berechnen')))");assert.equal(t('estr(last(b).e)'),'x + 2 = 45·1/5')

 // Fehlersuche nach dem Fund: eigener Auftrag, Status „Fehler gefunden“, keine Such-Hilfen
 store.clear();t('wayMemory=null;state.blocks=[]')
 const bug='eq-fehler-zahl-wegschaffen'
 t(`wayUpdate('${bug}',x=>x.found=true);wayContinue('${bug}');var b=find(active)`)
 assert(box().includes('<p>Rechne von hier aus richtig weiter.</p>'),box());assert(!box().includes('Genau eine Zeile'));assert(!box().includes('<summary>'));assert(box().includes('>Fehler gefunden<'))
 step("both(b,'add',N(5))");step(line('4x=16'));step("both(b,'div',N(4))");step(line('x=4'));assert(box().includes('>gelöst<'))
 // Gespeicherte Wege zeigen das Minus als −
 store.clear();t('wayMemory=null')
 t("wayUpdate('inequality-zwei-wege-negativer-faktor',x=>x.ways.push({kinds:['B·'],lines:[{e:parse('x>1'),why:'Auf beiden Seiten dividieren (-2)'}]}))")
 const seen=t("(()=>{const o=openModal;let a;openModal=(...x)=>a=x;try{wayOpen('inequality-zwei-wege-negativer-faktor')}finally{openModal=o}return a[2]})()")
 assert(seen.includes('Auf beiden Seiten dividieren (−2)'),seen)

 // alte Sterne
 assert.deepEqual(JSON.parse(t('JSON.stringify(state.progress)')),{5:3})
 store.clear();t('wayMemory=null;state.blocks=[];undo=[];redo=[]')
}

// Übersicht, Wege-Fenster und Fehlersuche
function overview(){
 store.clear();t("wayMemory=null;state.blocks=[];view='board';undo=[];redo=[]")
 const root=()=>{fake('#root').innerHTML='';t("view='ways';routes5.ways()");return fake('#root').innerHTML}
 const cards=h=>h.split('<article class="tile').length-1
 const modal=id=>t(`(()=>{const o=openModal;let a;openModal=(...x)=>a=x;try{wayOpen('${id}')}finally{openModal=o}return a?a[1]+a[2]:''})()`)
 // Anzeigetexte in Schulschreibweise, nicht in Eingabeschreibweise
 assert.deepEqual(tasks.flatMap(q=>['title','prompt','hints','lockNote','domain','misconception'].flatMap(k=>[].concat(q[k]??[]).filter(x=>/\^|\*|sqrt/.test(x)).map(x=>q.id+' '+k+': '+x))),[])
 assert(t("menus9.nav['Üben'].some(([l,f])=>l==='Rechenwege'&&f==='ways')"))

 // alle 24 Karten, gruppiert, mit Status, Text und Startknopf
 let h=root()
 assert.equal(cards(h),24);assert(h.includes('M7 3 · Lineare Gleichungen'),h.slice(0,900));assert.equal(h.split('<h2').length-1,new Set(tasks.map(q=>q.topic)).size)
 for(const q of tasks)assert(h.includes(q.title)&&h.includes(t(`esc(wayTask('${q.id}').prompt)`)),q.id)
 for(const w of ['Zwei Wege','Mit Einschränkung','Fehlersuche','Klasse 7','offen'])assert(h.includes(w),w)
 for(const q of tasks)assert(h.includes(q.format==='fehlersuche'?`wayOpen('${q.id}')`:`wayStart('${q.id}')`),q.id)
 assert(!h.includes(t("esc(wayTask('eq-fehler-zahl-wegschaffen').misconception)")))
 t("wayFilter.grade='8';waysPage()");h=fake('#root').innerHTML
 assert.equal(cards(h),tasks.filter(q=>q.grade===8).length);assert(!h.includes('>Klasse 7<')&&!h.includes('>Klasse 9<'))
 t("wayFilter.topic='inequality';waysPage()");assert.equal(cards(fake('#root').innerHTML),tasks.filter(q=>q.topic==='inequality').length)
 // Lernbereich passt nicht zur Klasse: Filter fällt auf „Alle“ zurück
 t("wayFilter.grade='7';waysPage()");assert.equal(cards(fake('#root').innerHTML),tasks.filter(q=>q.grade===7).length)
 t("wayFilter.grade='';wayFilter.topic=''")

 // kaputter Speicher und gesperrtes Speichern
 store.set('termwerk-rechenwege-v1','{kaputt');assert.equal(cards(root()),24)
 const get=ctx.localStorage.getItem,set=ctx.localStorage.setItem
 ctx.localStorage.getItem=ctx.localStorage.setItem=()=>{throw Error('gesperrt')}
 assert.equal(cards(root()),24);assert(modal('eq-fehler-zahl-wegschaffen').includes('wayPick('))
 ctx.localStorage.getItem=get;ctx.localStorage.setItem=set;store.clear();t('wayMemory=null')

 // Fehlersuche
 const id='eq-fehler-zahl-wegschaffen',q=tasks.find(x=>x.id===id),wrong=t(`esc(wayTask('${id}').misconception)`)
 const before=modal(id)
 assert.equal(before.split('wayPick(').length-1,q.lines.length);assert.equal(before.split('class="formula"').length-1,q.lines.length)
 assert(!before.includes(wrong));assert(!before.includes('wayContinue'))
 assert(before.includes('id="wayHints"'));assert(before.includes('<summary>Hilfe 1'));fake('#wayHints').innerHTML='alt'
 assert(!before.includes(t("formula(parse('4x=16'),false)")))
 const pick=i=>{fake('#wayFeedback').textContent='';t(`wayPick('${id}',${i})`);return fake('#wayFeedback').textContent}
 assert.equal(pick(0),'Das ist die Aufgabenstellung. Suche in den Zeilen darunter.')
 assert.equal(pick(1),'Diese Zeile folgt richtig aus der vorigen.')
 assert.equal(pick(3),'Diese Zeile folgt richtig aus der vorigen.')
 assert.equal(t(`wayEntry('${id}').found`),false)
 // Weiterrechnen geht erst nach dem Fund
 t(`wayContinue('${id}')`);assert.equal(t('state.blocks.length'),0)
 fake('#wayResult').innerHTML='';pick(q.wrongIndex)
 assert.equal(t(`wayEntry('${id}').found`),true)
 assert(fake('#wayResult').innerHTML.includes(wrong));assert(fake('#wayResult').innerHTML.includes('wayContinue'))
 // Nach dem Fund verschwinden die Such-Hilfen, die Karte zeigt den Stand
 assert.equal(fake('#wayHints').innerHTML,'');assert.equal(fake('#way-state-'+id).textContent,'Fehler gefunden')
 // erneut geöffnet: direkt der Fund, mit Wort und nicht nur Farbe
 const after=modal(id)
 assert(!after.includes('<summary>'));assert(root().includes('id="way-state-'+id+'">Fehler gefunden<'))
 assert(after.includes(wrong));assert(after.includes('way-wrong'));assert(after.includes('Hier steckt der Fehler'))
 t(`wayContinue('${id}')`)
 assert.equal(t('view'),'board');assert.equal(t('state.blocks.length'),1);assert.equal(t('estr(find(active).steps[0].e)'),t(`estr(safe(parse('${q.lines[q.wrongIndex-1]}')))`))
 t("wayPick('gibt-es-nicht',1);wayContinue('gibt-es-nicht');wayPick('eq-zwei-wege-klammer',1)")

 // Zwei Wege: zweiter Platz ist vor dem Fund ein leerer Rahmen
 store.clear();let two=modal('eq-zwei-wege-klammer')
 assert.equal(two.split('way-empty').length-1,2);assert(two.includes('Auf dem Blatt rechnen'))

 // Nach dem Neuladen (wayFirst ist weg) wird derselbe Weg auf demselben Block nicht getadelt
 t("state.blocks=[];wayStart('eq-zwei-wege-klammer');var b=find(active)")
 for(const c of ["both(b,'div',N(4))","change(b,parse('x-3=7'),'Berechnen')","both(b,'add',N(3))","change(b,parse('x=10'),'Berechnen')"])t(c)
 hush();t("wayFirst=null;b.steps=b.steps.slice(0,-1);change(b,parse('x=10'),'Berechnen')")
 assert.equal(toast(),'Gelöst. Findest du noch einen anderen Weg?')
 assert.equal(modal('eq-zwei-wege-klammer').split('way-empty').length-1,1)
 // nach „Neu beginnen“ zählt er wieder als derselbe Anfang
 t('wayRestart(b.id);b=find(b.id)')
 for(const c of ["both(b,'div',N(4))","change(b,parse('x-3=7'),'Berechnen')","both(b,'add',N(3))"])t(c)
 hush();t("change(b,parse('x=10'),'Berechnen')")
 assert.equal(toast(),'Dieser Weg beginnt wie dein erster. Probiere einen anderen Anfang.')
 store.clear();t('wayMemory=null;state.blocks=[];undo=[];redo=[]')
}

if(only){flow();overview();console.log('PASS Ablauf')}
else if(part!==null){routes();if(sweeps())process.exitCode=1}
else{
 locks()
 flow()
 overview()
 Promise.all(Array.from({length:PARTS},(_,i)=>new Promise(done=>{
  const child=spawn(process.execPath,[__filename,String(i)],{stdio:['ignore','pipe','pipe']});let out=''
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d)
  child.on('close',code=>done({code,out}))
 }))).then(results=>{
  for(const r of results)process.stdout.write(r.out)
  const lines=results.flatMap(r=>r.out.split('\n')).filter(l=>l.startsWith('ok '))
  const tight=results.flatMap(r=>r.out.split('\n')).filter(l=>l.startsWith('dicht '))
  if(results.some(r=>r.code!==0)||tight.length!==9||lines.length!==tasks.reduce((n,q)=>n+(q.routes?.length||1),0)){console.log('FAIL');process.exit(1)}
  console.log('PASS')
 })
}
