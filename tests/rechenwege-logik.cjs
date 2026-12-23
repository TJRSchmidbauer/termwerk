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
t("wayUpdate('eq-zwei-wege-klammer',x=>x.ways.push({kinds:['B·'],lines:[{e:{r:'=',l:{t:'v',v:'x'},h:{t:'n',n:10,d:1}},why:'+3'}]}))")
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

// Art eines Schritts
const ex=(a,b)=>t(`wayExpands(parse('${a}').l,parse('${b}').l)`)
for(const [a,b] of [['4(x-3)','4x-12'],['(x+4)^2','x*x+4x+4x+16'],['6(2x-1)+3','12x-3'],['3(x^2-1)/3','(3x^2-3*1)/3'],['(x/3+2)*6','2x+12']])assert(ex(a,b),a)
for(const [a,b] of [['4(x-3)/4','x-3'],['3(x+1)','(x+1)*3'],['6(2x-1)','6(-1+2x)'],['7((2x+5)-(x+1))','7(x+4)'],['sqrt(6)(x-2)/sqrt(6)','x-2'],['7x+28','7(x+4)']])assert(!ex(a,b),a)
const kind=(a,b,s='{}')=>t(`wayKind(parse('${a}'),parse('${b}'),${s})`)
assert.equal(kind('x-3=7','x=10',"{command9:{op:'add',a:N(3)}}"),'B+')
assert.equal(kind('x=10','x-3=7',"{command9:{op:'sub',a:N(3)}}"),'B+')
assert.equal(kind('4x=28','x=7',"{command9:{op:'div',a:N(4)}}"),'B·')
assert.equal(kind('4(x-3)=28','4x-12=28'),'K')
assert.equal(kind('10-(x-4)=3x+2','10-x+4=3x+2'),'K')
assert.equal(kind('28=4(x-3)','28=4x-12'),'K')
assert.equal(kind('7(2x+5)-7(x+1)','7((2x+5)-(x+1))'),'F')
assert.equal(kind('5x+5*3','5(x+3)'),'F')
assert.equal(kind('x(x+1)+2(x+1)','(x+2)(x+1)'),'F')
assert.equal(kind('6/((x-2)*3)=1','2/(x-2)=1'),'G')
assert.equal(kind('4(x-3)/4=7','x-3=7'),'G')
assert.equal(kind('x^2=9','x=3',"{why:'Quadratwurzel ziehen: beide Vorzeichen'}"),'W')
assert.equal(kind('3x+4x=7','7x=7'),'')
assert.equal(kind('10-(6-4)=x','10-2=x'),'')
assert.equal(kind('x/3+2=1','2+x/3=1'),'')
// Terme ohne Relationszeichen
assert.equal(kind('4(x-3)','4x-12'),'K')
assert.equal(kind('10-(x-4)','10-x+4'),'K')
assert.equal(kind('7x+28','7(x+4)'),'F')
assert.equal(kind('4(x-3)/4','x-3'),'G')
assert.equal(kind('17+4','21'),'')

// Zusammenfassen und Rechnen mit Zahlen im Nenner ist kein G
for(const [a,b] of [['x/3+x/3=2','2x/3=2'],['x/3+2x/3=2','x=2'],['x/2-x/3=3','x/6=3'],['x/(2*3)=1','x/6=1'],['(x+2)/(3+1)=2','(x+2)/4=2']])assert.equal(kind(a,b),'',a)
for(const [a,b] of [['6/((x-2)*3)=1','2/(x-2)=1'],['4(x-3)/4=7','x-3=7'],['(2x^2-18)/2=0','2x^2/2-18/2=0'],['6x/3=4','2x=4'],['6x/3+1=5','2x+1=5']])assert.equal(kind(a,b),'G',a)
// Zahlenklammer ist kein Ausklammern
assert.equal(kind('2x+3x=10','(2+3)x=10'),'')
assert.equal(kind('2(x+1)+3(x+1)=10','(2+3)(x+1)=10'),'')

// Mal und durch positive Wurzelkonstanten
const run=(start,op,a,q='')=>{t(`var wb=mathblock('${start}',0,0);${q&&`wb.assignment={title:'T',goal:'x=0',allowed:${q}};`}state.blocks.push(wb);both(wb,'${op}',parse('${a}').l)`);return t('estr(last(wb).e)')}
assert.equal(run('sqrt(6)(x-2)=3sqrt(6)','div','sqrt(6)'),'sqrt(6)·(x - 2)/sqrt(6) = 3·sqrt(6)/sqrt(6)')
assert.equal(t('last(wb).command9.op'),'div')
assert.equal(run('x<1','mul','sqrt(2)'),'x·sqrt(2) < 1·sqrt(2)')
assert.equal(run('x≥1','div','2sqrt(3)',"['div']"),'x/(2·sqrt(3)) ≥ 1/(2·sqrt(3))')
assert.throws(()=>run('x=1','div','sqrt(6)',"['add','reduce']"),/gesperrt/)
assert.throws(()=>run('x=1','div','sqrt(2)-sqrt(2)'))
assert.throws(()=>run('x=1','div','-sqrt(2)'))
assert.throws(()=>run('x<1','mul','sqrt(x)'))
assert.throws(()=>run('x+1','div','sqrt(2)'),/Gleichung/)
// Vorschaustreifen erlaubt denselben Fall
t("var wp=mathblock('x<1',0,0);state.blocks.push(wp);state.settings.fast=true")
assert.equal(t("preview9({id:wp.id},'div',parse('sqrt(2)').l)"),'| : sqrt(2)  →  x/sqrt(2) < 1/sqrt(2)')
assert.equal(t("preview9({id:wp.id},'div',parse('-sqrt(2)').l)"),undefined)
t('state.settings.fast=false')
// across erkennt weiterhin, ob both nur für die Vorschau ersetzt ist
assert.equal(t('both===detourBoth'),true)
// Gelöst
const solved=(id,e)=>t(`waySolved(wayTask('${id}'),parse('${e}'))`)
assert(solved('eq-zwei-wege-klammer','x=10'));assert(solved('eq-zwei-wege-klammer','10=x'))
assert(!solved('eq-zwei-wege-klammer','x=7+3'));assert(!solved('eq-zwei-wege-klammer','x=9'))
assert(solved('inequality-gesperrt-subtrahieren','3>=x'));assert(!solved('inequality-gesperrt-subtrahieren','x>=3'))
assert(solved('terms-zwei-wege-gemeinsamer-faktor','28+7x'))
assert(!solved('terms-zwei-wege-gemeinsamer-faktor','7(x+4)'));assert(!solved('terms-zwei-wege-gemeinsamer-faktor','3x+4x+28'))
assert(t("waySolved(wayTask('quad-zwei-wege-reinquadratisch'),{r:'=',l:V('x'),h:U('pm',N(3))})"))
assert(!solved('quad-zwei-wege-reinquadratisch','x=3'))
assert(solved('quad-zwei-wege-reinquadratisch','±3=x'));assert(!solved('quad-zwei-wege-reinquadratisch','x=±4'))
assert(!solved('eq-zwei-wege-klammer','x=±10'));assert(!solved('eq-zwei-wege-klammer','x<10'));assert(!solved('eq-zwei-wege-klammer','y=10'))
assert(!solved('eq-zwei-wege-klammer','x=20/2'));assert(!solved('eq-zwei-wege-klammer','2x=20'));assert(!solved('eq-zwei-wege-klammer','10'))
assert(solved('inequality-gesperrt-addieren','x>=3'));assert(solved('inequality-gesperrt-addieren','3<=x'))
assert(!solved('inequality-gesperrt-addieren','x>3'));assert(!solved('inequality-gesperrt-addieren','x=3'))
assert(solved('inequality-fehler-zeichen','x<-2'));assert(solved('inequality-fehler-zeichen','-2>x'));assert(!solved('inequality-fehler-zeichen','x<2'))
assert(solved('root-fehler-summe-unter-wurzel','17'));assert(!solved('root-fehler-summe-unter-wurzel','13+4'))
assert(!solved('root-fehler-summe-unter-wurzel','sqrt(289)'));assert(!solved('root-fehler-summe-unter-wurzel','x=17'))
// Dezimalzahl und Bruch als eine Zahl
for(const h of ['N(3,2)','neg(N(-3,2))'])assert(t(`waySolved({target:{type:'eq',v:'x',values:['1.5']}},{r:'=',l:V('x'),h:${h}})`),h)
assert(t("waySolved({target:{type:'eq',v:'x',values:['1.5']}},parse('x=1.5'))"))
// Beliebige Eingaben werfen nie
for(const e of ['undefined','null','{}',"{r:'='}","{r:'=',l:V('x')}","{r:'=',l:V('x'),h:{t:'neg'}}","{r:'=',l:V('x'),h:{t:'pm'}}","{l:{t:'div',a:N(1),b:N(0)}}","{l:{t:'add'}}","parse('x=1/0')","{r:'=',l:V('x'),h:{t:'n',n:1,d:0}}"])
 for(const id of ['eq-zwei-wege-klammer','quad-zwei-wege-reinquadratisch','inequality-gesperrt-addieren','terms-zwei-wege-gemeinsamer-faktor'])assert.equal(t(`waySolved(wayTask('${id}'),${e})`),false,id+' '+e)
assert.equal(t("waySolved(undefined,parse('x=1'))"),false)

// Arten eines ganzen Wegs
const way=(start,...moves)=>{t(`var ws=[{e:parse('${start}'),why:'Start'}]`);for(const [e,op,a] of moves)t(`ws.push({e:parse('${e}'),why:'',warning:false,command9:${op?`{op:'${op}',a:parse('${a}').l}`:'undefined'}})`);const k=t('JSON.stringify(wayKinds(ws))');assert.equal(t('JSON.stringify(wayKinds(JSON.parse(JSON.stringify(ws))))'),k);return JSON.parse(k)}
assert.deepEqual(way('4(x-3)=28',['4(x-3)/4=28/4','div','4'],['x-3=7'],['x-3+3=7+3','add','3'],['x=10']),['B·','B+'])
assert.deepEqual(way('x=5',['x*2=5*2','mul','2'],['x*2/2=5*2/2','div','2']),[])
assert.deepEqual(way('x=5',['x*2=10','mul','2'],['x=5','div','2']),[])
assert.deepEqual(way('x=5'),[]);assert.equal(t('JSON.stringify(wayKinds([]))'),'[]')
for(const [op,a,op2,a2] of [['add','3','sub','3'],['sub','3','add','3'],['mul','3','div','3'],['div','3','mul','3'],['add','3','add','-3'],['sub','x','sub','-x'],['add','2x','sub','x+x'],['add','(3)','sub','3'],['mul','3','mul','1/3'],['div','0.5','div','2'],['mul','-2','div','-2'],['mul','sqrt(6)','div','(sqrt(6))'],['mul','sqrt(2)','mul','1/sqrt(2)'],['div','sqrt(8)','mul','2sqrt(2)']])
 assert.deepEqual(way('x=5',['x=6',op,a],['x=7',op2,a2]),[],[op,a,op2,a2].join(' '))
for(const [op,a,op2,a2,k] of [['add','3','sub','4','B+'],['add','3','add','3','B+'],['mul','2','div','-2','B·'],['mul','2','mul','2','B·'],['mul','sqrt(2)','div','sqrt(3)','B·']])
 assert.deepEqual(way('x=5',['x=6',op,a],['x=7',op2,a2]),[k,k],[op,a,op2,a2].join(' '))
assert.deepEqual(way('x=5',['x+3=8','add','3'],['x*1+3=8','mul','3']),['B+','B·'])
// Nach dem Streichen entstehen neue Nachbarn
assert.deepEqual(way('x=5',['x=6','add','1'],['x=7','mul','2'],['x=8','div','2'],['x=9','sub','1']),[])
// Ausrechnen dazwischen trennt nicht; ein gezähltes G bleibt stehen
assert.deepEqual(way('x=2+3',['x+1=2+3+1','add','1'],['x+1=6'],['x=5','sub','1']),[])
assert.deepEqual(way('6x/3=4',['6x/3+1=4+1','add','1'],['2x+1=5'],['2x=4','sub','1']),['G'])
assert.deepEqual(way('6x/3=4',['2x=4'],['2x+0=4']),['G'])
// G nach B· zählt nicht, auch wenn die Befehle dazwischen gestrichen sind
assert.deepEqual(way('6x/3=4',['6x/3*2=8','mul','2'],['6x/3*2+1=9','add','1'],['2x*2+1=9'],['2x*2=8','sub','1']),['B·'])
// Ein anderer gezählter Schritt trennt
assert.deepEqual(way('4(x-3)=28',['4(x-3)+1=29','add','1'],['4x-12+1=29'],['4x-12=28','sub','1']),['B+','K','B+'])
// Echter Ablauf auf dem Blatt
t("var wk=mathblock('4(x-3)=28',0,0);state.blocks.push(wk);both(wk,'div',N(4));change(wk,parse('x-3=7'),'Kürzen');both(wk,'add',N(3))")
assert.deepEqual(JSON.parse(t('JSON.stringify(wayKinds(wk.steps))')),['B·','B+'])

// Verschiedene Wege
assert(t("wayDifferent(['B·','B+'],['K','B+','B·'])"))
assert(t("wayDifferent(['B·','K','B+'],['B·','B+'])"))
assert(!t("wayDifferent(['B·','B+','B·'],['B·','B+'])"))
assert(t("wayDifferent(['B+','B·'],['B·','B+'])"))
assert(!t("wayDifferent([],[])"))
// Klammer um die Variable ändert nichts am Gelöst-Sein
assert(solved('eq-zwei-wege-klammer','(x)=10'));assert(solved('eq-zwei-wege-klammer','10=(x)'))
assert(solved('inequality-gesperrt-subtrahieren','3>=(x)'))
// Terme: jeder Summand in Normalform
for(const e of ['34/2','9+8'])assert(!solved('root-fehler-summe-unter-wurzel',e),e)
for(const e of ['14x/2+28','7x+4*7','3x+4x+28','7*1*x+28','7x+28+0','x*x+7x+28-x*x'])assert(!solved('terms-zwei-wege-gemeinsamer-faktor',e),e)
for(const e of ['7x+28','28+7x','x*7+28','28+x*7'])assert(solved('terms-zwei-wege-gemeinsamer-faktor',e),e)
for(const e of ['-3+7x','7x-3','x*7-3'])assert(t(`waySolved({target:{type:'term',expr:'7x-3'}},parse('${e}'))`),e)
assert(!t("waySolved({target:{type:'term',expr:'7x-3'}},parse('7x+3'))"))

// Echte Abläufe auf dem Blatt: Befehle, Menüschritte und Ziehen
t("msg=m=>{globalThis.M=m};openModal=a=>{globalThis.M='MODAL '+a}")
const grew=(code,label)=>{const n=t('wf.steps.length');t(code);assert.equal(t('wf.steps.length'),n+1,label+' | '+t('estr(last(wf).e)')+' | '+t('globalThis.M'))}
const cmd=(o,a)=>grew(`both(wf,'${o}',parse('${a}').l)`,o+' '+a)
const op=(p,label)=>grew(`selected={id:wf.id,path:'${p}'};runOp(operations(last(wf).e,'${p}').findIndex(o=>o.label.startsWith('${label}')))`,p+' '+label)
const calc=(...ps)=>ps.forEach(p=>op(p,'Berechnen'))
const drag=(a,b,z='center')=>grew(`tryDrop({id:wf.id,path:'${a}'},{id:wf.id,path:'${b}',zone10:'${z}'})`,'ziehe '+a+' auf '+b)
const route=(id,moves)=>{t(`var wf=mathblock(wayTask('${id}').start,0,0);state.blocks=[wf];globalThis.M=''`);moves();assert(t(`waySolved(wayTask('${id}'),last(wf).e)`),id+' '+t('estr(last(wf).e)'));const k=JSON.parse(t('JSON.stringify(wayKinds(wf.steps))'));return k}
const differ=(a,b)=>t(`wayDifferent(${JSON.stringify(a)},${JSON.stringify(b)})`)
const both2=(id,one,two)=>{const a=route(id,one),b=route(id,two);assert.equal(differ(a,b),true,id);assert.equal(differ(a,route(id,one)),false,id);assert.equal(differ(b,route(id,two)),false,id)}
both2('eq-zwei-wege-klammer',
 ()=>{cmd('div','4');calc('l','h');cmd('add','3');calc('l','h')},
 ()=>{op('l','Ausmultiplizieren');calc('lb');cmd('add','12');calc('l','h');cmd('div','4');calc('l','h')})
both2('percent-zwei-wege-gutschein',
 ()=>{cmd('div','0.8');calc('l','h');cmd('add','10');calc('l','h')},
 ()=>{op('l','Ausmultiplizieren');calc('lb');cmd('add','8');calc('l','h');cmd('div','0.8');calc('l','h')})
both2('eq-zwei-wege-halbe-drittel',
 ()=>{cmd('mul','6');op('l','Ausmultiplizieren');op('h','Ausmultiplizieren');calc('la','lb','ha','hb');cmd('sub','2x');drag('laa','lb');drag('haa','hb');cmd('add','6');calc('l');drag('hb','haa')},
 ()=>{cmd('add','1');drag('lab','lb');calc('h');cmd('sub','x/3');drag('laa','lb');calc('h');cmd('mul','6');calc('l');drag('hb','haa');calc('h')})
both2('frac-zwei-wege-nenner',
 ()=>{cmd('mul','x-2');op('h','Ausmultiplizieren');calc('hb');cmd('add','6');calc('l','h');cmd('div','3');calc('l','h')},
 ()=>{cmd('div','3');op('l','Doppelbruch');op('la','2·3');drag('laab','lbb');calc('h');cmd('mul','x-2');cmd('add','2');calc('l','h')})

// Bruch mit Zahlennenner mal ganze Zahl wird gekürzt
const short=s=>t(`(()=>{const r=simplify(parse('${s}').l);return r&&str(r)})()`)
for(const [a,b] of [['x/3*6','2·x'],['6*(x/3)','2·x'],['x/4*6','3·x/2'],['(x+1)/3*6','2·(x + 1)'],['x/3*(-6)','-2·x'],['x/(-3)*6','-2·x'],['(-6)*(x/3)','-2·x'],['x/3*(-3)','-x'],['x/6*4','2·x/3'],['1/3*6','2']])assert.equal(short(a),b,a)
// Minus im Zähler und negativer Nenner heben sich beim Kürzen auf
assert.equal(short('-(4x)/(-4)'),'x');assert.equal(short('-(6x)/(-3)'),'2·x');assert.equal(short('-(4x)/(-3)'),'4/3·x');assert.equal(short('-(4x)/4'),null)
assert.equal(short('x/3*5'),null);assert.equal(short('x/4*7'),null)
for(const a of ['x/3*6','x/4*6','(x+1)/3*6','x/(-3)*6','x/3*(-6)'])assert(t(`equivalent(parse('${a}'),{l:simplify(parse('${a}').l)})`),a)

// Faktor mal Kehrbruch kürzt, Klammern bleiben ungerechnet
for(const [a,b] of [['5(x+2)*(1/5)','x + 2'],['5*(1/5)*(x+2)','x + 2'],['4x^2*(1/4)','x^2'],['1/5*(5(x+2))','x + 2'],['1/5*5(x+2)','x + 2'],['6(x+1)*(1/3)','2·(x + 1)'],['4x*(-1/4)','-x'],['-4x*(1/4)','-x'],['6x*(-1/3)','-2·x'],['6(x+1)*(1/4)','3·(x + 1)/2'],['2x*(1/4)','x/2'],['0.2*5(x+2)','x + 2']])assert.equal(short(a),b,a)
for(const a of ['5(x+2)*(1/3)','(x+2)*(1/5)','(10x+5)*(1/5)','0.5x*0.5','x*(1/5)','5(x+2)*(x/5)'])assert.equal(short(a),null,a)
// Bruch durch Zahl kürzt nur bei gemeinsamem Teiler, der Nenner bleibt
for(const [a,b] of [['(6/(x-2))/3','2/(x - 2)'],['(6/(x-2))/4','3/(2·(x - 2))'],['(6/(x-2))/(-3)','-2/(x - 2)'],['(3/(x-2))/3','1/(x - 2)'],['(6x/(x-2))/3','2·x/(x - 2)']])assert.equal(short(a),b,a)
for(const a of ['(6/(x-2))/5','(7/(x-2))/3','((x+6)/(x-2))/3'])assert.equal(short(a),null,a)
for(const a of ['5(x+2)*(1/5)','6(x+1)*(1/4)','4x*(-1/4)','(6/(x-2))/4','(6/(x-2))/(-3)'])assert(t(`(()=>{const a=parse('${a}').l,b=simplify(a),at=(n,x)=>n.t==='v'?N(x):n.a?n.b?B(n.t,at(n.a,x),at(n.b,x)):U(n.t,at(n.a,x)):n;return [3,5,-4,11].every(x=>eq(num(at(a,x)),num(at(b,x))))})()`),a)

// Klammern hinter Plus und Minus lösen sich in einem Schritt auf
const open=s=>t(`(()=>{const r=expand(parse('${s}').l);return r&&str(r)})()`)
for(const [a,b] of [['10-(x-4)','10 - x + 4'],['14x+35-(7x+7)','14·x + 35 - 7·x - 7'],['x+(2x-3)','x + 2·x - 3'],['-(x-4)','-x + 4'],['3x-(x-2)+5','3·x - x + 2 + 5'],['(x-2)+5','x - 2 + 5'],['5+(-(x-4))','5 - x + 4'],['10-(-x+4)','10 + x - 4'],['10-(6-4)','10 - 6 + 4'],['10-(x-(2+x))','10 - x + (2 + x)'],['(2x+5)-(x+1)','2·x + 5 - x - 1']])assert.equal(open(a),b,a)
for(const a of ['x+4','10-4x','10-(4x)','-(4x)','-(7)','x-(-3)','7(2x+5)-7(x+1)','10-3(x-4)','x','(x+1)^3'])assert.equal(open(a),null,a)
for(const a of ['10-(x-4)','-(x-4)','3x-(x-2)+5','10-(-x+4)','10-(x-(2+x))'])assert(t(`equivalent(parse('${a}'),{l:expand(parse('${a}').l)})`),a)
// Vorhandenes Ausmultiplizieren bleibt
assert.equal(open('3(x-4)'),'3·x - 3·4')
// Minusklammer ist K, Plusklammer nicht
assert.equal(kind('10-(x-4)=3x+2','10-x+4=3x+2'),'K')
assert.equal(kind('-(x-4)=1','-x+4=1'),'K')
assert.equal(kind('3x-(x-2)+5=1','3x-x+2+5=1'),'K')
assert.equal(kind('x+(2x-3)=1','x+2x-3=1'),'')
// Auch wenn dieselbe Summe an anderer Stelle stehen bleibt
assert.equal(kind('2(x+1)-(x+1)=1','2(x+1)-x-1=1'),'K')
// Dieselben Umwege wie in der Sperre zählen als Ausmultiplizieren
assert.equal(kind('6(2x-(2-1))=30','6*2x-6(2-1)=30'),'K')
assert.equal(kind('6(2x-1)=30','(2x-1)+(2x-1)+(2x-1)+(2x-1)+(2x-1)+(2x-1)=30'),'K')

// Ein G nach Mal oder Durch wird nie gezählt, auch wenn der Befehl gestrichen ist
const kinds=(start,moves)=>{t(`var wf=mathblock('${start}',0,0);state.blocks=[wf];globalThis.M=''`);moves();return JSON.parse(t('JSON.stringify(wayKinds(wf.steps))'))}
assert.deepEqual(kinds('x/2=5/2',()=>{cmd('mul','2');calc('l');cmd('div','2')}),[])
assert.deepEqual(kinds('x=5',()=>{cmd('mul','2');cmd('div','2');calc('l');calc('h')}),[])
assert.deepEqual(kinds('x=5',()=>{cmd('mul','2');cmd('div','2');drag('lab','lb');calc('h')}),[])
// Status der Fehlersuche: gefunden, aber noch nicht gelöst
store.clear();t('wayMemory=null');ctx.localStorage.getItem=k=>store.has(k)?store.get(k):null;ctx.localStorage.setItem=(k,v)=>{store.set(k,String(v))}
const stateOf=(id,found,solved)=>{store.clear();t(`wayMemory=null;wayUpdate('${id}',x=>{x.found=${found};x.solved=${solved}})`);return t(`wayStatus(wayTask('${id}'))`)}
assert.equal(stateOf('eq-fehler-zahl-wegschaffen',false,false),'offen')
assert.equal(stateOf('eq-fehler-zahl-wegschaffen',true,false),'Fehler gefunden')
assert.equal(stateOf('eq-fehler-zahl-wegschaffen',true,true),'gelöst')
assert.equal(stateOf('eq-gesperrt-teilen',true,false),'offen')
// Anzeigetexte: Minus als −, nicht als Bindestrich
const shown=JSON.parse(t('JSON.stringify(wayTasks.flatMap(q=>[q.title,q.prompt,...q.hints,q.lockNote,q.domain,q.misconception].filter(Boolean)).concat(Object.values(wayLockText)))'))
assert.deepEqual(shown.filter(x=>/(^|[\s(„=≠<>≤≥+·|])-(?=[\dxa-z(√])/.test(x)),[])
assert(shown.includes('Überlege, welche Rechnung eine −5 tatsächlich beseitigt.'));assert(shown.includes('x ≠ −1'))
// Die Bedingung steht schon im Kasten
assert.equal(t("wayTask('frac-zwei-wege-nenner').hints[0]"),'Multipliziere mit dem Nenner. Warum ist das für x ≠ 2 erlaubt?')
console.log('PASS')
