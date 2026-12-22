const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};state.settings.fast=true;state.blocks=[mathblock('x+y=8'),mathblock('x-y=2')];");
assert.equal(t("combineChoices10(state.blocks[0],0,state.blocks[1],0).map(o=>estr(o.e)).join(';')"),'2·x = 10;2·y = 6')
assert.equal(t("(()=>{let b=state.blocks[0],c=state.blocks[1];return estr(addCombination10(combineChoices10(b,0,c,0)[0],b,c,3,7).steps[0].e)})()"),'2·x = 10')
assert.equal(t("state.blocks.length"),3)
assert.equal(t("state.blocks[2].steps[0].links10.length"),2)
t("state.blocks=[mathblock('x=3'),mathblock('2x+y=10')];state.settings.fast=false");
assert.equal(t("combineChoices10(state.blocks[0],0,state.blocks[1],0).filter(o=>o.label.includes('einsetzen')).map(o=>estr(o.e)).join(';')"),'2·(3) + y = 10')
assert.equal(t("(()=>{let b=state.blocks[0],c=state.blocks[1];tryDrop({id:b.id,path:'h'},{id:c.id,path:'lab'});return estr(last(c).e)})()"),'2·(3) + y = 10')
assert.equal(t("state.blocks[1].steps[1].links10[0].id"),t("state.blocks[0].id"))
assert(t("blockHTML(state.blocks[1])").includes('data-connect10="1"'))
assert(t("blockHTML(state.blocks[1])").includes('printlink10'))
assert(t("(()=>{let data=clone(state),old=data.blocks[0].id;remapLinks10(data);return data.blocks[0].id!==old&&data.blocks[1].steps[1].links10[0].id===data.blocks[0].id})()"))
t("state.blocks=[mathblock('y=2x+1'),mathblock('y=3x-2')];state.settings.fast=false");
assert.equal(t("combineChoices10(state.blocks[0],0,state.blocks[1],0).find(o=>o.label==='Gleichsetzen')&&estr(combineChoices10(state.blocks[0],0,state.blocks[1],0).find(o=>o.label==='Gleichsetzen').e)"),'2·x + 1 = 3·x - 2')
console.log('canvas10 model tests passed')
