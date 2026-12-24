// Kurvendiskussion: viele zufällige Funktionen, jedes Merkmal numerisch gegengeprüft: node tests/kurve.cjs
// N=Anzahl je Familie, SEED=Startwert
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},focus(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const kurve=s=>{ctx.__s=s;return JSON.parse(vm.runInContext('JSON.stringify(kurve(graphTerm8(__s)))',ctx))}
const line=(r,key)=>r.sections.find(s=>s.key===key).lines.join(' | ')

// ---------- feste Beispiele ----------
let r=kurve('x^3-3x')
assert.equal(line(r,'domain'),'D = ℝ')
assert(line(r,'symmetry').includes('punktsymmetrisch'))
assert(line(r,'extrema').includes('H(−1 | 2)')&&line(r,'extrema').includes('T(1 | −2)'),line(r,'extrema'))
assert(line(r,'zeros').includes('x = −√3')&&line(r,'zeros').includes('x = √3'),line(r,'zeros'))
assert(line(r,'monotony').includes('steigend in ]−∞; −1]')&&line(r,'monotony').includes('fallend in [−1; 1]'),line(r,'monotony'))
assert(line(r,'inflection').includes('Wendepunkt W(0 | 0)'))
r=kurve('(x^2-1)/(x-1)')
assert(line(r,'domain').includes('D = ℝ ∖ {1}')&&line(r,'domain').includes('f(x) = x + 1'),line(r,'domain'))
assert(line(r,'gaps').includes('hebbare Lücke')&&line(r,'gaps').includes('L(1 | 2)'))
r=kurve('1/(x-2)^2')
assert(line(r,'gaps').includes('ohne Vorzeichenwechsel'))
r=kurve('(x^2+1)/(x-1)')
assert(line(r,'infinity').includes('Schräge Asymptote: y = x + 1'),line(r,'infinity'))
assert(line(r,'extrema').includes('H(1 − √2 | 2 − 2√2)'),line(r,'extrema'))
r=kurve('x^4')
assert(line(r,'inflection').startsWith('Kein Wendepunkt'));assert(line(r,'zeros').includes('vierfache'))
r=kurve('x^3');assert(line(r,'inflection').includes('Terrassenpunkt'));assert.equal(r.data.extrema.length,0);assert.equal(r.data.mono.length,1)
r=kurve('x^3-x-1');assert(line(r,'zeros').includes('x ≈ 1,325'),line(r,'zeros'))
r=kurve('x^4-4x^2+2');assert.equal(r.data.zeros.length,4);assert(line(r,'zeros').includes('≈'))
r=kurve('(x^2-2)(x^2-3)');assert(line(r,'zeros').includes('√2')&&line(r,'zeros').includes('√3'),line(r,'zeros'))
r=kurve('x/x');assert(line(r,'domain').includes('∖ {0}'));assert(r.data.constant);assert.equal(r.data.holes[0].y,1)
r=kurve('0x');assert(r.data.isZero)
r=kurve('1/(1/x)');assert(line(r,'domain').includes('∖ {0}'));assert.equal(r.data.holes.length,1)
r=kurve('x^0');assert(line(r,'domain').includes('∖ {0}'))
r=kurve('(x-1)(x-2)(x-3)(x-4)(x-5)');assert(r.ok&&r.data.zeros.length===5)
for(const s of ['sin(x)','sqrt(x)','abs(x)','2^x','x^(1/2)','ln(x)','x+π','x^5-x-1','(x^3-2)/(x-1)','1/(x-x)','(x+1)^9','99999999999999x','x^3000']){
 let res;try{res=kurve(s)}catch(e){res={ok:false,reason:e.message}}
 assert(!res.ok&&res.reason,s)
}

// Funde aus den Zufallsläufen
r=kurve('((4)x^2+(2)x-4)/((-3)x^2-6x-6)');assert.equal(line(r,'zeros').includes('−3 + √3'),false,line(r,'zeros'))
r=kurve('(x^2-4x+5)/(2(x^2-4x+5))');assert.equal(r.data.symmetry,'even')

r=kurve('999999999999x^2+123456789x-7');assert(line(r,'zeros').includes('x ≈')&&!line(r,'zeros').includes('√'),'überlange Wurzeln nur gerundet')

// ---------- Zufall ----------
let seed=+process.env.SEED||12345;const rnd=n=>{seed=(seed*48271)%2147483647;return seed%n},int=(a,b)=>a+rnd(b-a+1)
const N=+process.env.N||200
const pmul=(a,b)=>{const r=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>r[i+j]+=x*y));return r}
const der=p=>p.length>1?p.slice(1).map((c,i)=>c*(i+1)):[0]
const val=(p,x)=>p.reduceRight((s,c)=>s*x+c,0), size=(p,x)=>p.reduceRight((s,c)=>s*Math.abs(x)+Math.abs(c),0)
const txt=p=>p.map((c,i)=>c?'('+c+')'+(i?'x^'+i:''):'').filter(Boolean).reverse().join('+')||'0'
// Faktoren mit bekannten reellen Nullstellen
function factor(){
 switch(rnd(8)){
  case 0:case 1:case 2:{const m=[1,1,1,2,3][rnd(5)],k=int(-6,6);return {c:[-k,m],roots:[k/m]}}
  case 3:{const k=int(0,4);return {c:[-k,1],roots:[k]}}
  case 4:{const d=[2,3,5,6,7][rnd(5)],s=int(-2,2),c=s*s-d;return {c:[c,-2*s,1],roots:[s-Math.sqrt(d),s+Math.sqrt(d)]}}
  case 5:return {c:[int(1,5),0,1],roots:[]}
  case 6:{const s=int(-3,3);return {c:[s*s+int(1,4),-2*s,1],roots:[]}}
  default:return {c:[0,1],roots:[0]}
 }
}
function product(max){
 let c=[int(1,3)*(rnd(3)?1:-1)],roots=[],src=c[0]+'';const deg=int(0,max)
 while(c.length-1<deg){let f=factor();if(c.length-1+f.c.length-1>deg)continue;c=pmul(c,f.c);roots.push(...f.roots);src+='*('+txt(f.c)+')'}
 return {c,roots,src}
}
const random=deg=>{const c=Array.from({length:deg+1},()=>int(-6,6));c[deg]=int(1,4)*(rnd(2)?1:-1);return {c,roots:null,src:txt(c)}}
const families={
 'ganzrational aus Faktoren':()=>{const P=product(4);return {s:P.src,P,Q:{c:[1],roots:[]}}},
 'ganzrational beliebig':()=>{const P=random(int(1,4));return {s:P.src,P,Q:{c:[1],roots:[]}}},
 'ganzrational Grad 5-6':()=>{let c=[int(1,2)],roots=[],src=c[0]+'';for(let i=int(5,6);i>0;i--){const k=int(-4,4);c=pmul(c,[-k,1]);roots.push(k);src+='*(x-('+k+'))'}return {s:src,P:{c,roots,src},Q:{c:[1],roots:[]}}},
 'gebrochen aus Faktoren':()=>{let P=product(2),Q=product(2);while(Q.c.length<2)Q=product(2);return {s:'('+P.src+')/('+Q.src+')',P,Q}},
 'gebrochen mit Lücke':()=>{const k=int(-4,4),shared={c:[-k,1],src:'(x-('+k+'))'};const a=product(1),b=product(1);return {s:'('+a.src+'*'+shared.src+')/('+b.src+'*'+shared.src+')',P:{c:pmul(a.c,shared.c),roots:[...a.roots,k]},Q:{c:pmul(b.c,shared.c),roots:[...b.roots,k]}}},
 'gebrochen beliebig':()=>{const P=random(int(0,2)),Q=random(int(1,2));return {s:'('+P.src+')/('+Q.src+')',P,Q}},
 'Summe mit Bruch':()=>{const m=int(-3,3),t=int(-4,4),a=int(1,6)*(rnd(2)?1:-1),k=int(-4,4);return {s:'('+m+')x+('+t+')+('+a+')/(x-('+k+'))',P:{c:pmul([-k,1],[t,m]).map((c,i)=>i?c:c+a),roots:null},Q:{c:[-k,1],roots:[k]}}},
}
const evalText=t=>{const js=t.replace(/−/g,'-').replace(/(\d)√/g,'$1*√').replace(/√(\d+)/g,'Math.sqrt($1)').replace(/,/g,'.');assert(/^[-+*/() .\d]|^Math/.test(js),t);return Function('return '+js)()}
const near=(a,b,eps,msg)=>assert(Math.abs(a-b)<=eps*Math.max(1,Math.abs(a),Math.abs(b)),msg+': '+a+' ≠ '+b)
const stats={features:0,exact:0,rounded:0}
function check({s,P,Q}){
 const res=kurve(s);assert(res.ok,res.reason)
 const d=res.data,p=P.c,q=Q.c,p1=der(p),q1=der(q),p2=der(p1),q2=der(q1)
 const f=x=>val(p,x)/val(q,x)
 const f1=x=>(val(p1,x)*val(q,x)-val(p,x)*val(q1,x))/val(q,x)**2
 const f2=x=>{const Qx=val(q,x),n=val(p1,x)*Qx-val(p,x)*val(q1,x),n1=val(p2,x)*Qx-val(p,x)*val(q2,x);return (n1*Qx-2*n*val(q1,x))/Qx**3}
 // Zahlen: Rundungsgrenze für Zähler von f' und f''
 const s1=x=>(size(p1,x)*size(q,x)+size(p,x)*size(q1,x))/val(q,x)**2
 const s2=x=>(size(p2,x)*size(q,x)**2+size(p,x)*size(q2,x)*size(q,x)+2*size(p1,x)*size(q,x)*size(q1,x)+2*size(p,x)*size(q1,x)**2)/Math.abs(val(q,x))**3
 const text=(t,exact,x,what)=>{if(exact){stats.exact++;near(evalText(t),x,1e-9,what+' '+t)}else{stats.rounded++;near(evalText(t),x,6e-3,what+' '+t)}stats.features++}
 const appears=(x,list)=>list.some(z=>Math.abs(z-x)<1e-7)
 // Definitionsmenge
 for(const e of d.excluded){assert(Math.abs(val(q,e.x))<=1e-8*size(q,e.x),'Lücke ohne Nennernullstelle '+e.x);text(e.t,e.exact,e.x,'D')}
 if(Q.roots){for(const x of Q.roots)assert(appears(x,d.excluded.map(e=>e.x)),'Lücke fehlt '+x)}
 else{const disc=q.length===3?q[1]**2-4*q[0]*q[2]:1;assert.equal(d.excluded.length,q.length<2?0:q.length===2?1:disc>0?2:disc?0:1,'Anzahl Lücken')}
 // Jede Lücke ist genau Polstelle oder Loch
 assert.equal(d.poles.length+d.holes.length,d.excluded.length)
 const mult=(list,x)=>list.filter(z=>Math.abs(z-x)<1e-7).length
 for(const e of d.poles){
  const l=f(e.x-1e-6),rr=f(e.x+1e-6);assert(Math.abs(l)>50&&Math.abs(rr)>50,'keine Polstelle '+e.x+' '+l)
  assert.equal(l>0?'+∞':'−∞',e.left,'links '+e.x);assert.equal(rr>0?'+∞':'−∞',e.right,'rechts '+e.x)
  if(P.roots&&Q.roots)assert.equal(mult(Q.roots,e.x)-mult(P.roots,e.x),e.order,'Ordnung')
  stats.features++
 }
 for(const e of d.holes){near(f(e.x-1e-6),e.y,1e-3,'Loch links');near(f(e.x+1e-6),e.y,1e-3,'Loch rechts');text(e.yt,e.ye,e.y,'Loch y')}
 // Nullstellen
 const gap=x=>appears(x,d.excluded.map(e=>e.x))
 for(const z of d.zeros){
  assert(Math.abs(val(p,z.x))<=1e-8*size(p,z.x)&&!gap(z.x),'keine Nullstelle '+z.x);text(z.t,z.exact,z.x,'N')
  if(P.roots&&Q.roots)assert.equal(mult(P.roots,z.x)-mult(Q.roots,z.x),z.mult,'Vielfachheit bei '+z.x+': '+s)
  const a=f(z.x-1e-3),b=f(z.x+1e-3);const noise=1e-13*size(p,z.x)/Math.abs(val(q,z.x));if(Math.abs(a)>noise&&Math.abs(b)>noise)assert.equal(a*b<0,z.mult%2===1,'Vorzeichenwechsel bei '+z.x)
 }
 if(P.roots&&!d.isZero)for(const x of P.roots)if(!gap(x))assert(appears(x,d.zeros.map(z=>z.x)),'Nullstelle fehlt '+x)
 // y-Achse
 if(Math.abs(val(q,0))<1e-12)assert.equal(d.yint,null);else{near(d.yint.y,f(0),1e-9,'y-Achse');near(evalText(d.yint.t),f(0),6e-3,'y-Text')}
 // Symmetrie
 const xs=[0.3137,0.7719,1.4142+0.01,2.618,3.91,5.55,8.123,13.7]
 const ok=sign=>xs.every(x=>Math.abs(f(-x)-sign*f(x))<=1e-8*Math.max(1,Math.abs(f(x))))
 const gapsSym=d.excluded.every(e=>gap(-e.x))
 assert.equal(d.symmetry==='even'||d.symmetry==='both',ok(1)&&gapsSym,'Achsensymmetrie')
 assert.equal(d.symmetry==='odd'||d.symmetry==='both',ok(-1)&&gapsSym,'Punktsymmetrie')
 // Monotonie und Krümmung auf einem dichten Raster (deckt auch fehlende Extrem- und Wendestellen auf)
 const special=[...d.excluded.map(e=>e.x),...d.extrema.map(e=>e.x),...d.inflections.map(e=>e.x)]
 const grid=[];for(let x=-30.00137;x<30;x+=0.0137)grid.push(x);for(const x of [50,200,1000])grid.push(x,-x)
 // auch dicht neben jeder besonderen Stelle
 for(const x of special)grid.push(x-2e-3,x+2e-3)
 const inside=(list,x)=>list.filter(I=>(I.a===null||x>I.a)&&(I.b===null||x<I.b))
 for(const x of grid){
  if(special.some(z=>Math.abs(z-x)<1e-3))continue
  for(const [list,g,sc,name] of [[d.mono,f1,s1,'Monotonie'],[d.curvature,f2,s2,'Krümmung']]){
   const v=g(x);if(!(Math.abs(v)>1e-9*sc(x)))continue
   const I=inside(list,x);assert.equal(I.length,1,name+' Intervall bei '+x);assert.equal(I[0].s,Math.sign(v),name+' bei '+x)
  }
 }
 for(const [list,g,pts,name] of [[d.mono,f1,d.extrema,'Extremum'],[d.curvature,f2,d.inflections,'Wendepunkt']]){
  // Wo zwei Intervalle mit verschiedenem Vorzeichen ohne Lücke aneinanderstoßen, muss ein Punkt stehen
  for(let i=1;i<list.length;i++){const x=list[i].a;assert.equal(list[i-1].b,x);if(!gap(x)&&list[i-1].s!==list[i].s)assert(appears(x,pts.map(e=>e.x)),name+' fehlt bei '+x)}
  for(const e of pts){const i=list.findIndex(I=>I.a===e.x);assert(i>0&&list[i-1].s!==list[i].s,name+' ohne Vorzeichenwechsel '+e.x)}
 }
 for(const e of [...d.extrema,...d.inflections]){near(e.y,f(e.x),1e-7,'y-Wert');text(e.xt,e.xe,e.x,'x');text(e.yt,e.ye,e.y,'y')}
 for(const e of d.extrema){
  assert(Math.abs(f1(e.x))<=1e-7*s1(e.x),'f\' ≠ 0')
  const a=f(e.x-1e-4),b=f(e.x+1e-4);const eps=1e-13*size(p,e.x)/Math.abs(val(q,e.x));assert(e.kind==='H'?a<=e.y+eps&&b<=e.y+eps:a>=e.y-eps&&b>=e.y-eps,e.kind+' '+e.x)
 }
 for(const e of d.inflections){assert(Math.abs(f2(e.x))<=1e-6*s2(e.x),'f\'\' ≠ 0');assert.equal(e.kind==='TP',Math.abs(f1(e.x))<=1e-7*s1(e.x),'Terrassenpunkt')}
 // Unendlich und Asymptoten
 for(const [x,l] of [[-1e6,d.limits[0]],[1e6,d.limits[1]]]){
  if(l.endsWith('∞'))assert(l==='+∞'?f(x)>1e3:f(x)<-1e3,'Grenzwert '+l+' '+f(x))
  else assert(Math.abs(f(x)-evalText(l))<1e-3,'Grenzwert '+l+' '+f(x))
 }
 if(d.asym&&d.asym.coeffs.length)for(const x of [1e5,-1e5])assert(Math.abs(f(x)-val(d.asym.coeffs,x))<0.05,'Asymptote')
 // Markierte Punkte liegen auf dem Graphen
 for(const e of res.points)if(e.kind!=='L')assert(Math.abs(f(e.x)-e.y)<=1e-6*Math.max(1,Math.abs(e.y),size(p,e.x)/Math.abs(val(q,e.x))*1e-3),'Markierung '+e.kind)
}
let total=0,fails=[]
for(const [name,make] of Object.entries(families)){
 for(let i=0;i<N;i++){const c=make();try{check(c);total++}catch(e){fails.push(name+': '+c.s+' → '+e.message.split('\n')[0])}}
}
assert.equal(fails.length,0,fails.length+' Fehler\n'+fails.slice(0,8).join('\n'))
console.log('kurve: PASS ('+total+' Zufallsfunktionen, '+stats.features+' Merkmale, davon '+stats.rounded+' gerundete Angaben)')
