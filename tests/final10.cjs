const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};closeModal=()=>{};state.settings.autoFlip=true;state.settings.fast=false")
for(const [p,q] of [['laa','lba'],['lba','laa']]){
 let r=t(`(()=>{let b=mathblock('(3*x)/(3*5)');state.blocks=[b];let e=last(b).e;let a=get(e,'la'),d=get(e,'lb');let u=fractionFactors10(a,'la')[0].p,v=fractionFactors10(d,'lb')[0].p;tryDrop({id:b.id,path:${p==='laa'?'u':'v'}},{id:b.id,path:${p==='laa'?'v':'u'},zone10:'center'});return [estr(last(b).e),equivalent(b.steps[0].e,last(b).e)]})()`)
 console.log(r);assert(r[1]);assert.equal(r[0],'x/5')
}
assert(t("polygon10([5,5],[[0,0],[0,10],[10,10],[10,0]])"))
assert(!t("polygon10([11,5],[[0,0],[0,10],[10,10],[10,0]])"))
console.log(t("lassoUnits10(mathblock('2x+3x+7=17'),p=>p==='laa'||p==='lab')"))
assert.deepEqual(Array.from(t("lassoUnits10(mathblock('2x+3x+7=17'),p=>p==='laa'||p==='lab')")),['laa','lab'])
assert(t("(()=>{let b=mathblock('x/x=1');change(b,parse('1=1'),'gekürzt');return !safeLinkRow10(b,1)})()"))
assert(t("(()=>{let b=mathblock('2x=6');return safeLinkRow10(b,0)})()"))
console.log('PASS')
