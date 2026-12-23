// Direkte Manipulation und Handschrift ohne Browser: node tests/fix-gesten.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},closest(){return fake('card')},insertBefore(){},setAttribute(){},focus(){},insertAdjacentHTML(){},querySelectorAll:()=>[],append(){},scrollIntoView(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const run=s=>vm.runInContext(s,ctx),q=JSON.stringify

// Term an Pfad p auf die andere Seite ziehen; Ergebnis: neue Zeile oder Fehlertext
run(`function dropRel(src,p){const b=mathblock(src,0,0);state.blocks=[b];active=b.id;try{tryDrop({id:b.id,path:p},{id:b.id,rel:true})}catch(x){return '!'+x.message}return b.steps.length>1?estr(last(b).e):''}`)
const drop=(src,p)=>run(`dropRel(${q(src)},${q(p)})`)
const applied=(src,p,want)=>{const got=drop(src,p);assert(got.includes(want),src+' '+p+': '+got+' (erwartet '+want+')')}
const refused=(src,p,want)=>{const got=drop(src,p);assert(got.startsWith('!')&&got.includes(want),src+' '+p+': '+got+' (erwartet Hinweis '+want+')')}

// 1: negative Zahl an der Ziffer greifen behält das Vorzeichen
applied('x-(-3)=7','lba','+ (-3) = 7 + (-3)')
applied('-3x=12','la','= 12/(-3)')
applied('x/(-3)=4','lba','= 4·(-3)')
applied('x*(-2)=8','lba','= 8/(-2)')
applied('x+-3=5','lb','= 5 + 3')

// 2: Basis und Hochzahl (auch unter Wurzel, Betrag, Funktion) nicht wie Summand oder Faktor verschieben
for(const [src,p] of [['2^x+1=9','lab'],['2^x+1=9','laa'],['x^2+3=12','lab'],['x^2+3=12','laa'],['2x^2=18','lbb'],['2x^2=18','lba'],['(x+1)^2=9','lb']])refused(src,p,'Hochzahl')
refused('sqrt(x)=3','la','Wurzel');refused('abs(x)+1=4','laa','Betrag');refused('sin(x)=1','la','Funktion')
applied('x^2+3=12','la','- x^2');applied('2x^2=18','la','/2')
assert(drop('x^2=9','lb').startsWith('') && !drop('x^2=9','lb').startsWith('!'),'Wurzelfälle bleiben')

// Handschrift: Striche aus Stützpunkten, dicht abgetastet
const stroke=(...pts)=>{const o=[];for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[u,v]=pts[i],n=Math.ceil(Math.hypot(u-a,v-b)/3);for(let k=0;k<n;k++)o.push([a+(u-a)*k/n,b+(v-b)*k/n])}o.push(pts.at(-1));return o}
const row=(...s)=>run(`lineGuess(${q(s)}).map(g=>g[0]).join('')`),single=(...s)=>run(`twGuess(${q(s)})[0][0]`)
const reads=(want,...s)=>{assert.equal(row(...s),want,'Zeile '+want);assert.equal(single(...s),want,'Einzelzeichen '+want)}

// 5: schräge 1 bleibt 1, Schrägstrich und Minus bleiben
for(const tilt of [0,6,9,11,14]){const dx=70*Math.tan(tilt*Math.PI/180);reads('1',stroke([40+dx,20],[40,90]));reads('1',stroke([40,90],[40+dx,20]))}
reads('1',stroke([40,20],[46,90]))
reads('/',stroke([80,20],[40,90]));reads('/',stroke([40,90],[80,20]))
reads('-',stroke([20,50],[80,53]))

console.log('fix-gesten: alle Prüfungen bestanden')
