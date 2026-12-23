const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
let store={},locked=false
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){if(locked)throw Error('voll');store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};closeModal=()=>{}")
const call=(fn,...args)=>{ctx.args=args;const r=t(`JSON.stringify(${fn}(...args))`);return r===undefined?r:JSON.parse(r)}

// Die 12 Aufgaben unverändert (Prüfsumme über Textaufgaben.json)
const tasks=call('(()=>txtTasks)')
assert.equal(tasks.length,12)
assert.equal(tasks.find(q=>q.id==='text-aufzug').answerHint,'Es gibt nur ganze Kisten. Prüfe, ob der Aufzug mit deiner Zahl überladen wäre.')
assert.equal(crypto.createHash('sha256').update(JSON.stringify(tasks)).digest('hex'),'3b53f1a8e8864c206f612b73dcf64b02e3c1fbdb2929c350f73038069a6e8fe1')

const term=(id,input,expected)=>call('((id,i,e)=>txtTermCheck(txtTask(id),i,e))',id,input,expected)
const equation=(id,model,input)=>call('((id,m,i)=>txtEquationCheck(txtTask(id),m,i))',id,model,input)
const answer=(id,model,input)=>call('((id,m,i)=>txtAnswerCheck(txtTask(id),m,i))',id,model,input)
const SOLVED='Das ist schon die Lösung. Stelle zuerst die Gleichung aus dem Text auf.'

// Jede Aufgabe mit jedem Modell: hinterlegte Terme, Gleichungen und Antwort werden angenommen
for(const q of tasks){
 q.models.forEach((m,i)=>{
  for(const [name,expr] of m.terms)assert.equal(term(q.id,expr,expr),'',q.id+' '+name)
  for(const e of m.eqs){
   assert.equal(equation(q.id,i,e),'',q.id+' '+e)
   const [l,r]=e.split(/[=≤]/),sign=e.match(/[=≤]/)[0]
   assert.equal(equation(q.id,i,r+(sign==='≤'?'≥':'=')+l),'',q.id+' vertauscht '+e)
   assert.equal(equation(q.id,i,'2·('+l+')'+sign+'2·('+r+')'),'',q.id+' verdoppelt '+e)
   assert.equal(equation(q.id,i,l+'-('+r+')'+sign+'0'),'',q.id+' auf 0 '+e)
  }
  assert.equal(answer(q.id,i,q.answer.value).ok,true,q.id)
  assert.equal(answer(q.id,i,' '+q.answer.value+',0 '+q.answer.unit).ok,true,q.id+' mit Einheit')
 })
}
// Umstellungen: ausmultipliziert, Komma, Brüche
assert.equal(equation('text-theater',0,'60-5x=45'),'')
assert.equal(equation('text-beet',0,'26=4x+6'),'')
assert.equal(equation('text-helm',0,'x-0,15x=51'),'')
assert.equal(equation('text-bus',0,'360=15·x'),'')
assert.equal(equation('text-bus',0,'15=360/x'),'')

// „:“ ist auch ein Geteiltzeichen
assert.equal(term('text-bus','360:x','360/x'),'')
assert.equal(term('text-becken','x:6','x/6'),'')
assert.equal(equation('text-becken',0,'x:6+x:3=1'),'')
assert.equal(equation('text-bus',0,'360:x=15'),'')

// Vorgerechnet (ax=c, ax+b=0), wenn keine hinterlegte Gleichung des Modells so aussieht
const AHEAD='Du hast schon weitergerechnet. Stelle zuerst die Gleichung mit den Angaben aus dem Text auf.'
for(const [id,i,e] of [['text-rad',0,'4x=20'],['text-rad',0,'2x=10'],['text-rad',0,'20=4·x'],['text-rad',0,'4x-20=0'],['text-rad',0,'0=20-4x'],['text-rad',0,'x-5=0'],['text-rad',0,'4x=26-6'],['text-theater',0,'-5x=-15'],['text-becken',0,'x/2=1'],['text-aufzug',0,'35x≤520'],['text-aufzug',0,'520≥35x'],['text-aufzug',0,'35x-520≤0'],['text-kletter'.replace('kletter','klettern'),0,'6x=30']])assert.equal(equation(id,i,e),AHEAD,id+' '+e)
for(const [id,i,e] of [['text-helm',0,'0,85x=51'],['text-helm',0,'0,85x-51=0'],['text-bus',0,'15x=360'],['text-terrasse',1,'x²=81'],['text-fall',0,'t^2=9'],['text-theater',0,'60-5x=45'],['text-rad',0,'26=4x+6'],['text-rad',0,'4x+6-26=0']])assert.equal(equation(id,i,e),'',id+' '+e)

// x im Nenner: nach Multiplikation mit x gleichwertig
for(const [id,i,e] of [['text-garten',0,'x+5=84/x'],['text-garten',0,'84:x=x+5'],['text-becken',0,'1/6+1/3=1/x'],['text-bus',0,'360=15·x'],['text-bus',0,'15=360/x'],['text-garten',1,'x-5=84/x']])assert.equal(equation(id,i,e),'',id+' '+e)
for(const [id,i,e] of [['text-rad',0,'4x²+6x=26x'],['text-garten',0,'x+5=83/x'],['text-garten',0,'x-5=84/x'],['text-becken',0,'1/6-1/3=1/x']])assert.notEqual(equation(id,i,e),'',id+' '+e)
assert.equal(equation('text-bus',0,'360/x-15=0'),'')
assert.equal(equation('text-garten',0,'x²+5x-84=0'),'')
assert.equal(equation('text-terrasse',0,'x^2+4x+4=81'),'')
assert.equal(equation('text-fall',0,'45=5t²'),'')
assert.equal(equation('text-fall',0,'t^2=9'),'')
assert.equal(equation('text-aufzug',0,'600>=35x+80'),'')

// Schon gelöst
for(const [id,i,e] of [['text-theater',0,'x=3'],['text-theater',0,'3=x'],['text-theater',0,'x=(60-45)/5'],['text-bus',0,'x=360/15'],['text-bus',0,'360/15=x'],['text-fall',0,'t=3'],['text-fall',0,'t=±3'],['text-aufzug',0,'x≤104/7']])assert.equal(equation(id,i,e),SOLVED,e)

// Falsches wird abgelehnt, auch mit zufällig gleicher Lösung, wenn nicht gleichwertig
for(const [id,i,e] of [
 ['text-garten',0,'(x-7)²=0'],['text-garten',0,'x²=49'],['text-garten',0,'x(x-5)=84'],
 ['text-fall',0,'5t=15'],['text-terrasse',0,'x²=49'],
 ['text-beet',0,'2x+2(x-3)=26'],['text-beet',0,'x+(x+3)=26'],['text-theater',0,'12x+7(5-x)=45'],
 ['text-bus',0,'360x=15'],['text-bus',0,'x/360=15'],['text-helm',0,'0,15x=51'],
 ['text-rad',0,'x=x'],['text-rad',0,'4x+6=4x+6'],['text-rad',0,'0=0'],['text-rad',0,'26=26'],
 ['text-aufzug',0,'35x+80<600'],['text-aufzug',0,'35x+80≥600'],['text-aufzug',0,'35x+80=600'],['text-rad',0,'4x+6≤26'],
 ['text-rad',0,'4x+6'],['text-rad',0,'4y+6=26'],['text-fall',0,'5x^2=45'],['text-rad',0,'4x+6=='],['text-rad',0,''],['text-rad',0,'x'.repeat(300)],
]){
 const msg=equation(id,i,e)
 assert(msg&&msg!==SOLVED,id+' '+e+' '+msg)
 assert(!/\d/.test(msg),'Rückmeldung verrät keine Zahl: '+msg)
}
// Terme: gleichwertig, numerisch bei Brüchen, sonst abgelehnt
assert.equal(term('text-theater','7·x','7x'),'')
assert.equal(term('text-theater','60−12x','12(5-x)'),'')
assert.equal(term('text-bus','(720/2)/x','360/x'),'')
assert.equal(term('text-becken','x·1/6','x/6'),'')
assert.equal(term('text-helm','15x/100','0.15x'),'')
assert.equal(term('text-fall','t²·5','5t^2'),'')
for(const [i,e] of [['x-5','5-x'],['5-x=2','5-x'],['5-y','5-x'],['','5-x'],['5-','5-x'],['1/(x-x)','5-x']])assert(term('text-theater',i,e),i)

// Antworten
const wrong=(id,m,v)=>{const r=answer(id,m,v);assert.equal(r.ok,false,id+' '+v);return r.msg}
const ASKED='Prüfe, wonach gefragt ist.'
const hint=id=>tasks.find(q=>q.id===id).answerHint
for(const v of ['-12','−12','-7'])assert.equal(wrong('text-garten',0,v),hint('text-garten'))
for(const v of ['-7','-12'])assert.equal(wrong('text-garten',1,v),hint('text-garten'))
assert.equal(wrong('text-garten',1,'12'),ASKED)
assert.equal(wrong('text-garten',0,'12'),ASKED)
for(const v of ['14,86','14.857','104/7','15'])assert.equal(wrong('text-aufzug',0,v),hint('text-aufzug'),v)
assert.equal(wrong('text-terrasse',1,'9'),ASKED);assert.equal(wrong('text-terrasse',0,'9'),ASKED)
assert.equal(wrong('text-terrasse',0,'-11'),hint('text-terrasse'));assert.equal(wrong('text-terrasse',1,'-9'),hint('text-terrasse'))
assert.equal(wrong('text-fall',0,'-3'),hint('text-fall'))
assert.equal(wrong('text-beet',1,'8'),ASKED);assert.equal(wrong('text-beet',0,'8'),ASKED)
assert.equal(wrong('text-theater',1,'2'),ASKED)
assert.equal(wrong('text-alter',1,'16'),ASKED)
assert(!/\d/.test(wrong('text-rad',0,'6')))
// Ausgeschriebene Einheiten
for(const [id,v] of [['text-helm','60 Euro'],['text-helm','60€'],['text-helm','60 EUR'],['text-rad','5 Stunden'],['text-rad','5 h'],['text-rad','5h'],['text-rad','5 Std.'],['text-rad','1 0'.replace('1 0','5 Stunden.')],['text-beet','5 Meter'],['text-terrasse','7 Meter'],['text-fall','3 s'],['text-fall','3 Sek'],['text-fall','t = 3 s'],['text-alter','12 Jahre alt'],['text-theater','3 Karten'],['text-theater','3 Kinderkarten'],['text-aufzug','14 Kisten'],['text-bus','24 Personen'],['text-klettern','5 Mal'],['text-klettern','5 Besuche']])assert.equal(answer(id,0,v).ok,true,id+' '+v)
const EMPTY='Hier fehlt noch deine Antwort.',UNIT='Prüfe die Einheit. Welche gemeint ist, steht neben dem Feld.',UNREADABLE='Diese Zahl kann ich nicht lesen. Schreibe sie mit Ziffern.'
for(const v of ['','   '])assert.equal(wrong('text-rad',0,v),EMPTY)
for(const [id,v] of [['text-beet','5 cm'],['text-rad','5 Minuten'],['text-helm','60 Cent'],['text-fall','3 h'],['text-rad','5 m']])assert.equal(wrong(id,0,v),UNIT,id+' '+v)
for(const v of ['fünf','5+1','5,,2','Stunden','1/0'])assert.equal(wrong('text-rad',0,v),UNREADABLE,v)

assert.equal(answer('text-bus',0,'24 Person').ok,true);assert.equal(answer('text-beet',0,'5 cm').ok,false,'falsche Einheit')

// Auswahl zur Variable: alle Modelle und falschen Angebote, gemischt, aber immer gleich
for(const q of tasks){
 const a=call('((id)=>txtOptions(txtTask(id)))',q.id)
 assert.deepEqual(a,call('((id)=>txtOptions(txtTask(id)))',q.id))
 assert.deepEqual(a.map(o=>o.label).sort(),[...q.models.map(m=>m.label),...q.wrong.map(w=>w[0])].sort())
}
assert(tasks.some(q=>call('((id)=>txtOptions(txtTask(id)))',q.id)[0].model===undefined),'nicht immer steht das Richtige vorn')

// Speicher
const KEY='termwerk-text-v1',entry=id=>call('txtEntry',id)
const empty={step:1,solved:false,done:false,marks:[],draft:{pick:'',terms:[],eq:'',answer:''}}
assert.deepEqual(entry('text-rad'),empty)
for(const bad of ['kaputt','null','[1,2]','7','{"text-rad":7}','{"text-rad":{"step":"3","solved":"ja","marks":"x","draft":5}}','{"text-rad":{"step":99,"marks":[-1,99,"0",1.5],"model":7,"terms":[1,2],"eq":{}}}']){
 store[KEY]=bad
 assert.deepEqual(entry('text-rad'),empty,bad)
 assert.equal(t("txtStatus('text-rad')"),'offen',bad)
}
// Stufe nur so weit, wie die gespeicherten Angaben tragen
store[KEY]=JSON.stringify({'text-rad':{step:5,solved:false,model:0,terms:['4x','7x'],eq:'4x+6=26'}})
assert.equal(entry('text-rad').step,3)
store[KEY]=JSON.stringify({'text-rad':{step:5,solved:false,model:0,terms:['4x','4x+6'],eq:'x=5'}})
assert.equal(entry('text-rad').step,4)
store[KEY]=JSON.stringify({'text-rad':{step:5,solved:true,done:true,model:0,terms:['4x','4x+6'],eq:'4x+6=26'},'neu-aus-zukunft':{step:3,solved:true,x:1},'__proto__':5})
assert.equal(entry('text-rad').step,5);assert.equal(t("txtStatus('text-rad')"),'gelöst')
t("txtUpdate('text-beet',x=>x.marks=[0])")
const saved=JSON.parse(store[KEY])
assert.deepEqual(saved['neu-aus-zukunft'],{step:3,solved:true,x:1},'fremde Einträge bleiben')
assert.equal(saved['text-rad'].solved,true);assert.equal(t("txtStatus('text-beet')"),'begonnen')
locked=true;t("txtUpdate('text-fall',x=>x.marks=[1])");assert.deepEqual(entry('text-fall').marks,[1],'gesperrter Speicher');locked=false

// Teilen
assert.equal(t("shareText('gibt-es-nicht')"),null);assert.equal(t("shareText('__proto__')"),null)
for(const q of tasks){
 const s=t(`(()=>{const s=shareText('${q.id}');return JSON.stringify([s.title,s.prompt,typeof s.open])})()`)
 assert.deepEqual(JSON.parse(s),[q.title,q.text.replace(/\{([^|}]*)\|[^}]*\}/g,'$1'),'function'])
 assert.deepEqual(call('shareDecode',call('shareEncode',[{k:'x',id:q.id}])),[{k:'x',id:q.id}])
}
console.log('textaufgaben: PASS')
