const fs=require('fs'),vm=require('vm'),assert=require('assert')
const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
let elements={},calls=[]
const pen=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push([k,...a])},set:(t,k,v)=>(t[k]=v,true)})
const fake=sel=>elements[sel]??={remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext:()=>pen}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}}
vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx)
t("render=()=>{};save=()=>{};closeModal=()=>{};var opened=[];openModal=(...a)=>opened.push(a)")
const block=text=>t(`var b=mathblock(${JSON.stringify(text)},0,0);state.blocks.push(b);b`)
const lastLine=()=>t('estr(last(b).e)')
const conditions=()=>t('blockHTML(b)').match(/Definitionsbereich|Bedingungen dieser Zeile|Weiterer Fall/)

// 1: π ist eine positive Konstante
for(const [start,op,by,rel] of [['A=π·r^2','div','π','='],['x/π=2','mul','π','='],['2·x<π','div','π','<'],['x≥1','div','2·π','≥'],['x<1','mul','π^2','<']]){
 t('opened=[]');block(start);t(`both(b,'${op}',parse('${by}').l)`)
 assert.equal(t('opened.length'),0,start+': kein Dialog')
 assert.equal(t('b.steps.length'),2,start+': geteilt')
 assert.equal(t('last(b).e.r'),rel,start)
 assert(!conditions(),start+': keine Bedingung')
}
// negative Vielfache von π drehen bei Ungleichungen nicht stillschweigend falsch
block('x<1');assert.throws(()=>t("both(b,'div',parse('-π').l)"));
// Variablen neben π bleiben Bedingungen
block('y=π');t("opened=[];both(b,'div',parse('π·x').l)");assert.equal(t('opened.length'),1);const html=t('opened[0][2]').replace(/<[^>]*>/g,'');assert.match(html,/x = 0/);assert.doesNotMatch(html,/π = 0/)

// 2: Wertetabelle vergleicht ohne Rundungsfehler
const row=(text,x)=>{block(text);t('opened=[];active=b.id;valueTable()');return [...t('opened[0][2]').matchAll(/<tr><th>(-?\d)<\/th>(.*?)<\/tr>/g)].find(m=>+m[1]===x)[2].replace(/.*<td>/,'').replace('</td>','')}
for(const [text,x,want] of [['0,1x≤0,3',3,'erfüllt'],['0,1x≥0,3',3,'erfüllt'],['0,1x>0,3',3,'nicht erfüllt'],['0,1x<0,3',3,'nicht erfüllt'],['0,1x=0,3',3,'erfüllt'],['0,1x≠0,3',3,'nicht erfüllt'],['0,1x+0,2x-0,3x≤0',3,'erfüllt'],['x>2',3,'erfüllt'],['x>3',3,'nicht erfüllt'],['π·0,1x≤π·0,3',3,'erfüllt'],['sqrt(2)x>3·sqrt(2)',3,'nicht erfüllt'],['0,1x+0,2x-0,3x+π≤π',3,'erfüllt'],['1/x≤1',0,'—']])assert.equal(row(text,x),want,text)

// 3: Leerzeichen zwischen Zahlen ist kein Malzeichen
for(const text of ['x=1 000','3 4','1 000 000+1','x=2,5 3','x^2 3','2x=1\u00a0000','12 .5'])assert.throws(()=>t(`parse(${JSON.stringify(text)})`),e=>/Leerzeichen/.test(e.message),text)
for(const [a,b] of [[' x = 3 ','x=3'],['3 x','3·x'],['2 (x+1)','2·(x+1)'],['3 · 4','3*4'],['x^2 + 3','x^2+3'],['2 π r','2·π·r'],['sqrt 4 x','sqrt(4)·x']])assert.equal(t(`JSON.stringify(parse(${JSON.stringify(a)}))`),t(`JSON.stringify(parse(${JSON.stringify(b)}))`),a)

// 4: steile Funktionen bleiben sichtbar (beide Zeichenfunktionen)
const H=260,canvas={width:400,height:H,getContext:()=>pen}
// Kurvenzüge: alles zwischen dem letzten beginPath vor dem jeweiligen stroke
const curve=()=>{const end=calls.map(c=>c[0]).lastIndexOf('stroke'),start=calls.map(c=>c[0]).lastIndexOf('beginPath',end),pts=calls.slice(start+1,end);return pts.slice(1).flatMap((c,i)=>c[0]==='lineTo'?[[pts[i][1],pts[i][2],c[1],c[2]]]:[])}
const graph=expr=>{calls=[];ctx.canvas=canvas;t(`drawGraph(canvas,{expr:${JSON.stringify(expr)}})`);return curve()}
const probe=expr=>{calls=[];ctx.canvas=canvas;t(`paintProbe(canvas,parse(${JSON.stringify(expr)}),0)`);const i=calls.findIndex(c=>c[0]==='setLineDash'&&!c[1].length);calls=calls.slice(i);const n=calls.findIndex(c=>c[0]==='stroke');calls=calls.slice(0,n+1);return curve()}
const through=(lines,x)=>lines.some(([x0,y0,x1,y1])=>x0<=x&&x1>=x&&Math.min(y0,y1)<=H/2&&Math.max(y0,y1)>=H/2)
for(const expr of ['200x','-200x','5000x','x^9·1000','300(x-0,013)']){const x=expr.startsWith('300')?200.26:200
 for(const [name,draw] of [['drawGraph',graph],['paintProbe',probe]]){const lines=draw(expr);if(!expr.startsWith('x^9'))assert(through(lines,x),name+' '+expr);assert(lines.some(([,y0,,y1])=>Math.min(y0,y1)<0&&Math.max(y0,y1)>0),name+' '+expr+' verlässt das Fenster')
  assert(!calls.some(c=>c[0]==='fillText'&&/Kein Graph/.test(c[1])),expr)}}
graph('x+1000');assert(calls.some(c=>c[0]==='fillText'&&/Kein Graph/.test(c[1])),'wirklich außerhalb')
// große Sprünge und Polstellen bleiben getrennt: kein Strich über die Stelle hinweg
const across=(expr,xs)=>{for(const [draw,s] of [[graph,20],[probe,26]]){const lines=draw(expr);for(const x of xs){const px=200+x*s;assert.equal(lines.filter(([x0,,x1])=>x0<px&&x1>px).length,0,expr+' bei x='+x)}}}
across('1/(x-0,025)',[0.025]);across('8abs(x-0,025)/(x-0,025)',[0.025]);across('tan(x)',[-3*Math.PI/2,-Math.PI/2,Math.PI/2,3*Math.PI/2])

// 6: auch kleine Polstellen und Sprünge sind keine Striche
across('0,05/(x-0,025)',[0.025]);across('abs(x-0,025)/(x-0,025)',[0.025])
// flache und stetige Verläufe bleiben durchgezogen
for(const expr of ['x','x^2/4','abs(x)','sin(3x)','3x'])for(const [draw,s] of [[graph,20],[probe,26]])assert(draw(expr).some(([x0,,x1])=>x0<200.5&&x1>=200.5||x0<=199.5&&x1>199.5),expr)

// 5: hebbare Definitionslücken als offener Kreis
const holes=(expr,draw)=>{calls=[];if(draw==='graph')t(`drawGraph(canvas,{expr:${JSON.stringify(expr)}})`);else t(`paintProbe(canvas,parse(${JSON.stringify(expr)}),-3)`);return calls.filter(c=>c[0]==='arc'&&c[3]===4).map(c=>[c[1],c[2]])}
for(const [draw,s] of [['graph',20],['probe',26]])for(const [expr,points] of [['(x^2-1)/(x-1)',[[1,2]]],['(x-2)/(x-2)',[[2,1]]],['(3x-1)(x+1)/(3x-1)',[[1/3,4/3]]],['(x^2-4)/((x-2)(x+2))',[[2,1],[-2,1]]],['1/(x-1)',[]],['1/(x-1)^2',[]],['0,05/(x-0,025)',[]],['abs(x-1)/(x-1)',[]],['x/(x-x)',[]],['(x-20)/(x-20)',[]],['x+1',[]]]){
 const got=holes(expr,draw).sort((a,b)=>a[0]-b[0]),want=points.map(([x,y])=>[200+x*s,H/2-y*s]).sort((a,b)=>a[0]-b[0])
 assert.equal(got.length,want.length,draw+' '+expr);got.forEach((p,i)=>assert(Math.abs(p[0]-want[i][0])<0.01&&Math.abs(p[1]-want[i][1])<0.01,draw+' '+expr+' '+p))
}

console.log('fix-mathe: ok')
