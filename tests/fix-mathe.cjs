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

console.log('fix-mathe: ok')
