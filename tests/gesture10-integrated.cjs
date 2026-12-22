const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);

function run(expr,src,dst){return t("(()=>{let b=mathblock("+JSON.stringify(expr)+");state.blocks=[b];render=()=>{};save=()=>{};tryDrop("+JSON.stringify(src).replace('{','{')+".id?{}:{..."+JSON.stringify(src)+",id:b.id},{..."+JSON.stringify(dst)+",id:b.id});return estr(last(b).e)})()")}
for(let c of [
 ['2x+3x+7',{path:'laa'},{path:'lab',zone10:'center'},'5·x + 7'],
 ['x-y+3',{path:'lab'},{path:'laa',zone10:'before'},'-y + x + 3'],
 ['2x+4y=9',{path:'laa'},{path:'lb',zone10:'after'},null],
 ['2+3+4+5=20',{path:'laaa',multi10:['laaa','lb']},{path:'h',side:'h'},'2 + 3 + 4 + 5 - (2 + 5) = 20 - (2 + 5)'],
 ['2+3+4+5',{path:'laaa',multi10:['laaa','lb']},{path:'lab',zone10:'after'},'3 + 4 + 2 + 5'],
 ['3x-3x+2',{path:'laa'},{path:'lab',zone10:'center'},'2']
 ]){try{let got=run(c[0],c[1],c[2]);console.log(c[0],got);assert.equal(got,c[3])}catch(e){if(c[3]!==null)throw e;console.log('rejected',e.message)}}
