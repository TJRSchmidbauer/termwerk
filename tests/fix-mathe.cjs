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

console.log('fix-mathe: ok')
