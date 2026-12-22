const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
for(const n of [12,7,0,-12,1,7/8,9007199254740991]){
 const options=t("numberChoices10(parse('"+n+"').l)");console.log(n,options.map(o=>t("str("+JSON.stringify(o.b)+")")))
 for(const o of options){assert(t("eq(num("+JSON.stringify(o.b)+"),parse('"+n+"').l)"))}
}
t("render=()=>{};save=()=>{};state.blocks=[mathblock('12x=24')];active=state.blocks[0].id;selected={id:active,path:'la'}")
t("replaceNumber10(state.blocks[0],'la',parse('3*4').l)");assert(t("equivalent(state.blocks[0].steps[0].e,last(state.blocks[0]).e)"))
assert.throws(()=>t("replaceNumber10(mathblock('12'),'l',parse('7').l)"))
