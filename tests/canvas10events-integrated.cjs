const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,innerHeight:800,window:{addEventListener(){}},console,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new'),elementFromPoint:()=>null},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
const handlers={};const board=fake('.board');board.addEventListener=(k,f)=>handlers[k]=f;board.querySelectorAll=()=>[];board.getBoundingClientRect=()=>({left:0,top:0,width:1800,height:1300});fake('.viewport').getBoundingClientRect=()=>({left:0,top:0,right:900,bottom:750});fake('header').getBoundingClientRect=()=>({bottom:80});
ctx.document.createElementNS=(ns,tag)=>({namespaceURI:ns,classList:{add(){}},setAttribute(){},append(){},remove(){}});ctx.document.body.append=()=>{};
t("render=()=>{};save=()=>{};mode='math';state.blocks=[mathblock('x+y=8'),mathblock('x-y=2')];var menuSeen10=null;connectMenu10=(b,i,c,j)=>menuSeen10={id:b.id,i,to:c.id,j};wireConnectors10(document.querySelector('.board'))")
let a=t("state.blocks[0].id"),b=t("state.blocks[1].id");
const make=(id)=>{let block={dataset:{id}},row={...fake(id+'row'),dataset:{index:'0'},closest:()=>block},el={...fake(id+'handle'),dataset:{connect10:'0'},getBoundingClientRect:()=>({left:100,top:100,width:40,height:44}),setPointerCapture(){},releasePointerCapture(){},closest(q){return q==='[data-connect10]'?this:q==='.step[data-index]'?row:q==='.block'?block:null}};return {el,row}}
const src=make(a),dest=make(b),ev={button:0,pointerId:1,clientX:120,clientY:122,target:src.el,preventDefault(){},stopImmediatePropagation(){}};
handlers.pointerdown(ev)
ctx.document.elementFromPoint=()=>dest.el
handlers.pointermove({...ev,clientX:330,clientY:320})
handlers.pointerup({...ev,clientX:330,clientY:320})
assert.equal(JSON.stringify(t("menuSeen10")),JSON.stringify({id:a,i:0,to:b,j:0}))
console.log("connector pointer drag tested")
