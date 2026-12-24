// Zufallstest (fester Seed): Jede Umformung der App muss die Lösungsmenge erhalten
// oder die Abweichung durch Bedingung, Fallunterscheidung oder Warnung kenntlich machen.
const fs=require('fs'),vm=require('vm'),assert=require('assert')
const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
let elements={}
const pen=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)})
const fake=sel=>elements[sel]??={remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext:()=>pen}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}}
vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx)
t("render=()=>{};save=()=>{};closeModal=()=>{};var ok=null;openModal=(a,b,c,d)=>{ok=d};detourMenu=()=>{};state.settings.autoFlip=true")

const SEED=+process.env.SEED||20261223,CASES=+process.env.CASES||700
let s=SEED>>>0
const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let a=Math.imul(s^s>>>15,1|s);a^=a+Math.imul(a^a>>>7,61|a);return((a^a>>>14)>>>0)/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)],int=(a,b)=>a+Math.floor(rnd()*(b-a+1)),nz=(a,b)=>{let n=0;while(!n)n=int(a,b);return n}
const lin=()=>pick(['x','2x','-x','3x'])+pick(['','+'+int(1,5),'-'+int(1,5)])
const term=()=>pick([lin,lin,()=>String(int(-6,9)),()=>'x^2',()=>'x^2-'+pick([1,4,9]),
 ()=>nz(-6,6)+'/('+lin()+')',()=>'('+lin()+')/('+lin()+')',()=>'('+lin()+')/'+int(2,4),()=>'x/x',()=>'(x^2-'+pick([1,4])+')/(x-'+pick([1,2])+')',
 ()=>'sqrt('+lin()+')',()=>'sqrt(x^2)',()=>'sqrt(x)*sqrt(x)',()=>'('+lin()+')*('+lin()+')',()=>int(2,4)+'('+lin()+')',()=>'('+lin()+')^2',()=>'x*('+lin()+')',()=>'sqrt(x)/sqrt(x)',()=>'(sqrt(x))^2'])()
const side=()=>rnd()<.55?term()+pick(['+','-'])+term():term()
const operands=['2','-3','1/2','-1/4','x','-x','x-1','x+2','2x','x^2+1','x^2','0','1/x','sqrt(x)','x/x','π','-sqrt(2)']

// eigene Auswertung: ± ergibt mehrere Werte, undefiniert ergibt keinen
function vals(a,x){
 if(a.t==='n')return[a.n/a.d];if(a.t==='v')return a.v==='π'?[Math.PI]:[x]
 const l=vals(a.a,x)
 if(!a.b){return l.flatMap(v=>{const r=a.t==='group'?[v]:a.t==='neg'?[-v]:a.t==='pm'?[v,-v]:a.t==='abs'?[Math.abs(v)]:a.t==='sqrt'?(v<-1e-12?[]:[Math.sqrt(Math.max(0,v))]):[NaN];return r})}
 return l.flatMap(u=>vals(a.b,x).flatMap(v=>{if(a.t==='div')return Math.abs(v)<1e-12?[]:[u/v];if(a.t==='pow'){const r=u**v;return Number.isFinite(r)?[r]:[]}return[a.t==='add'?u+v:a.t==='sub'?u-v:u*v]}))
}
function holds(e,x){
 return vals(e.l,x).some(l=>vals(e.h,x).some(r=>{const d=l-r,z=Math.abs(d)<=1e-9*(Math.abs(l)+Math.abs(r))+(grid.includes(x)?1e-13:1e-9)
  return {'=':z,'≠':!z,'<':!z&&d<0,'>':!z&&d>0,'≤':z||d<0,'≥':z||d>0}[e.r]}))
}
const grid=[];for(let k=-72;k<=72;k++)grid.push(k/12);grid.push(-17.5,-11,11,23,Math.SQRT2,-Math.SQRT2)
function divisorZero(a,x){if(!a)return false;if(a.t==='div'&&vals(a.b,x).some(v=>Math.abs(v)<1e-12))return true;return divisorZero(a.a,x)||divisorZero(a.b,x)}
// Was die App nach der letzten Zeile behauptet: genau die Bedingungen, die sie unter der Zeile anzeigt
const zeroAt=(item,x)=>item.variable?Math.abs(item.value.n/item.value.d-x)<1e-12:vals(item.divisor,x).every(v=>Math.abs(v)<1e-12)
function claimed(b,x){
 if(b.steps.some(st=>st.warning))return null
 const info=t('stepConditions')(b,b.steps.length-1)
 for(const c of info.cases)if(c.root.variable==='x'&&zeroAt(c.root,x))return c.summary.startsWith('Lösung der')?true:null
 if(info.excluded.some(item=>zeroAt(item,x)))return false
 if((info.domain||[]).some(d=>{const v=vals(d.arg,x);return !v.length||v.some(y=>d.rel==='>'?y<=1e-12:y<-1e-12)}))return false
 return holds(b.steps.at(-1).e,x)
}
// Nullstellen von links − rechts, damit auch Lösungen zwischen den Gitterpunkten verglichen werden
function roots(e){
 const f=x=>{const l=vals(e.l,x),r=vals(e.h,x);return l.length===1&&r.length===1?l[0]-r[0]:NaN},out=[]
 for(let k=-600;k<600;k++){let a=k/50+.0013,c=(k+1)/50+.0013,u=f(a),v=f(c);if(!(u*v<0))continue
  for(let i=0;i<60;i++){const m=(a+c)/2,w=f(m);if(u*w<=0)c=m;else{a=m;u=w}}
  // Werte dicht an einem Gitterpunkt sind Rundungsreste und dort schon exakt geprüft
  if(Math.abs(f(a))<1e-9&&!grid.some(g=>Math.abs(g-a)<1e-4))out.push(a)}
 return out
}
function paths(a,p,out=[]){if(!a)return out;out.push(p);paths(a.a,p+'a',out);paths(a.b,p+'b',out);return out}
const allPaths=e=>[...paths(e.l,'l'),...paths(e.h,'h')]

const found=new Map();let steps=0
for(let n=0;n<CASES;n++){
 const start=side()+pick(['=','=','=','<','>','≤','≥'])+side()
 let b
 try{ctx.start=start;b=t('var b=mathblock(start,0,0);state.blocks=[b];active=b.id;b')}catch{continue}
 const start0=b.steps[0].e,zeros=roots(start0)
 for(let tries=0,done=0;tries<60&&done<4;tries++){
  const e=b.steps.at(-1).e,ps=allPaths(e),kind=pick(['op','across','both','both','drop','detour','root'])
  const p=pick(ps),q=pick(ps);let what
  Object.assign(ctx,{p,q});const len=b.steps.length
  state:{}
  try{
   if(kind==='op'){const ops=t('operations(last(b).e,p)').filter(o=>o.e);if(!ops.length)continue;const o=pick(ops);ctx.o=o;what=o.label+' @'+p;t('change(b,o.e,o.label)')}
   else if(kind==='across'){what='Ziehen '+p+' auf Gegenseite';t("across(b,p,p[0]==='l'?'h':'l')")}
   else if(kind==='both'){ctx.op=pick(['add','sub','mul','div','mul','div']);ctx.arg=pick(operands);what='Beide Seiten '+ctx.op+' '+ctx.arg;t('both(b,op,parse(arg).l)')}
   else if(kind==='drop'){ctx.rel=rnd()<.15;what='Ziehen '+p+' -> '+(ctx.rel?'=':q);t("tryDrop({id:b.id,path:p,side:p[0]},{id:b.id,path:rel?undefined:q,side:rel?undefined:q[0],rel})")}
   else if(kind==='detour'){const c=t('detourData(b,p)');if(!c.length)continue;const o=pick(c);ctx.o=o;what=o.label;t('o.run()')}
   else{what='Wurzelfälle';t('rootCases(b)')}
   if(t('ok')){t('ok()');t('ok=null')}
  }catch(err){if(err instanceof assert.AssertionError)throw err;t('ok=null');continue}
  if(b.steps.length===len)continue
  done++;steps++
  // Am Rand einer Ungleichung entscheiden nur Rundungsreste, dort zählt das Gitter
  const bad=[...grid,...(start0.r==='='?[...zeros,...roots(b.steps.at(-1).e)]:[])].find(x=>{const c=claimed(b,x);return c!==null&&c!==holds(start0,x)})
  if(bad!==undefined){
   const line=t('estr')(b.steps.at(-2).e)+'  →  '+t('estr')(b.steps.at(-1).e)
   const key=kind+' '+what.replace(/[\s@].*/,'')+' '+b.steps.at(-1).why
   if(!found.has(key))found.set(key,[what,line,'x='+bad,'Start: '+start].join(' | '))
   break
  }
 }
}
console.log('Seed',SEED,'·',CASES,'Aufgaben ·',steps,'geprüfte Umformungen ·',found.size,'Abweichungsarten')
for(const v of found.values())console.log(' -',v)
assert.equal(found.size,0,'unmarkierte Abweichungen')

// Feste Fälle: sichtbare Bedingung und Probe
t("ok=null;var b=mathblock('(2x-2)/(2x+2)*sqrt(x)*2/sqrt(x)=2',0,0);state.blocks=[b];both(b,'div',parse('2x').l);if(ok)ok()")
assert.doesNotMatch(t('blockHTML(b)'),/Weiterer Fall/,'x = 0 liegt nicht in der Definitionsmenge')
t("state.settings.manual=true")
const run=(start,...lines)=>{ctx.start=start;t('var b=mathblock(start,0,0);state.blocks=[b];active=b.id;ok=null');for(const l of lines){if(typeof l==='string'){ctx.l=l;t('var f=safe(parse(l)),g=equivalent(last(b).e,f);change(b,f,g?"geprüft":"ungeprüft",!g)')}else{ctx.l=l[1];ctx.op=l[0];t('both(b,op,parse(l).l);if(ok){ok();ok=null}')}}return t('blockHTML(b)').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')}
assert.match(run('sqrt(x+1)=2'),/Definitionsbereich · x \+ 1 ≥ 0/)
assert.match(run('ln(x-1)=0'),/x − 1 > 0/)
assert.doesNotMatch(run('sqrt(x^2+1)=2'),/≥/)
// Bruchgleichung: der gefundene Wert liegt nicht in der Definitionsmenge
assert.match(run('x/(x-2)=2/(x-2)',['mul','x-2'],'x=2'),/Probe.*x = 2 gehört nicht zur Definitionsmenge/)
assert.match(run('6/(x-2)=3',['mul','x-2'],'6=3x-6','x=4'),/Probe.*x = 4 erfüllt/)
// Wurzelgleichung mit von Hand quadrierter Zeile: Scheinlösung wird benannt
let text=run('sqrt(x+2)=x','x+2=x^2','x=-1')
assert.match(text,/x = −1 ist eine Scheinlösung/)
assert.match(run('sqrt(x+2)=x','x+2=x^2','x=2'),/Probe.*x = 2 erfüllt/)
text=run('sqrt(x^2)=3','x^2=9','x=±3')
assert.match(text,/x = 3 erfüllt/);assert.match(text,/x = −3 erfüllt/)
assert.match(run('sqrt(2y+3)=y','2y+3=y^2','y=-1'),/y = −1 ist eine Scheinlösung/)
assert.match(run('x=sqrt(x)+2','x=4'),/x = 4 erfüllt/)
// Keine Probe ohne Bruch oder Wurzel und nicht vor der Lösung
assert.doesNotMatch(run('2x=4','x=2'),/Probe/)
assert.doesNotMatch(run('x/2=4'),/Probe/)
assert.doesNotMatch(run('6/(x-2)=3',['mul','x-2']),/Probe/)
// Kürzen von Potenzen: keine Summanden mit 0, die Bedingung bleibt sichtbar
for(const [from,to] of [['x^5/x^2','x^3'],['2x^4/x','2·x^3'],['(x^3-x)/(x-1)','x^2 + x']]){
 ctx.start=from;t('var b=mathblock(start,0,0);state.blocks=[b];var a=last(b).e.l;change(b,{r:null,l:simplify(a)},"gekürzt")')
 assert.equal(t('estr(last(b).e)'),to,from);assert.match(t('blockHTML(b)').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),/Definitionsbereich · x ≠/)
}
console.log('feste Fälle: ok')
