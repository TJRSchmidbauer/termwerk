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

// Zeichen aus eigenen Vorlagen (Raster 10x14), Höhe 70, Breitenfaktor ax
const P=(...l)=>l.map(x=>x.split(' ').map(t=>t.split(',').map(Number)))
const arc=(cx,cy,rx,ry,a0,a1)=>Array.from({length:25},(_,i)=>{const a=(a0+(a1-a0)*i/24)*Math.PI/180;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)]})
const write=(t,ax=1)=>t.map(l=>stroke(...l.map(([x,y])=>[40+x*5*ax,20+y*5])))
const shows=(want,t,ax)=>{const s=write(t,ax);assert.equal(row(...s),want,'Zeile '+want+' Breite '+ax);assert.equal(single(...s),want,'Einzelzeichen '+want+' Breite '+ax)}

// 3: schmal und breit geschriebene Zeichen
const zero=[arc(4.5,7,4.5,7,-90,-450)],two=[[...arc(4.5,3.8,4.5,3.8,180,385),[0,14],[9,14]]],three=[[...arc(4,3.5,4,3.5,200,450),...arc(4,10.5,4.5,3.5,270,520)]]
const eight=[[...arc(4.5,3.5,3.8,3.5,-20,-270),...arc(4.5,10.5,4.5,3.5,270,630),...arc(4.5,3.5,3.8,3.5,90,-20)]]
for(const ax of [.55,.75,1,1.3]){shows('0',zero,ax);shows('2',two,ax);shows('3',three,ax);shows('8',eight,ax)}
shows('<',P('9,0 0,5 9,10'),.55);shows('=',P('0,3 10,3','0,8 10,8'),.55);shows(')',[arc(0,7,6,8,-60,60)],.55)
shows('4',P('6,0 0,10 9,10','6,4 6,14'),.75)
shows('y',P('0,0 0,5 2,7 6,6 8,0','8,0 8,11 6,14 1,13'),.75)

// 4: übliche Schreibvarianten
const bows=[arc(1,5,4,5,-80,80),arc(9,5,4,5,260,100)],openFour=P('1,0 0,9 9,9','7,0 7,14'),closedFour=P('7,14 7,0 0,10 9,10'),baseOne=P('1,4 5,0 5,14','1,14 9,14'),bentY=P('0,0 0,5 2,7 6,6 8,0','8,0 8,11 6,14 1,13')
for(const ax of [.6,.75,1,1.3]){shows('x',bows,ax);shows('4',openFour,ax);shows('4',closedFour,ax);shows('1',baseOne,ax);shows('y',bentY,ax)}

// 6: Teile einer Summe wirken nicht als Faktor auf die ganze Seite
for(const [src,p] of [['(2x+3)/(x-1)=4','laab'],['(2x+3)/(x-1)=4','lbab'],['x/2+1/3=5','lba'],['1/(x+1)=2','lbab'],['x+3-3x=1','lba'],['3(x+2)=12','lbab']])refused(src,p,'Teil einer Summe')
refused('3x=12','lb','Faktor')
applied('(2x+3)/(x-1)=4','lb','= 4·(x - 1)');applied('1/(x+1)=2','lb','= 2·(x + 1)')
applied('3x=12','la','= 12/3');applied('3(x+2)=12','la','= 12/3');applied('x/2=5','lb','= 5·2');applied('2x+3=11','lb','= 11 - 3')

// 7: Hochzahl auch bei kleiner Schrift (x etwa 17 bis 50 px hoch)
const box=(t,x,y,w,h)=>t.map(l=>stroke(...l.map(([a,b])=>[x+a/10*w,y+b/14*h])))
const ex=P('0,0 9,10','9,0 0,10'),power=(h,dy)=>[...box(ex,20,60,h*.8,h*14/10),...box(two,20+h*.8+6,60-dy,h*.45,h*.7)]
for(const h of [17,21,25,29,36,50])assert.equal(row(...power(h,h*.5)),'x^2','x² Höhe '+h)
// gleiche Grundlinie bleibt ohne Hochzeichen
for(const h of [21,36,50])assert(!row(...power(h,-h*.6)).includes('^'),'kein Hochzeichen '+h)
// eine hohe Klammer macht das folgende Zeichen nicht zur Hochzahl
assert(!row(...box([arc(10,7,6,8,120,240)],10,20,30,34),...box(ex,32,22,18,18)).includes('^'),'(x')

// Kleine, zittrige Schrift (30 px, fester Zufall): schmale Vorlagen dürfen nicht alles an sich ziehen
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const shaky=(want,t,min)=>{let ok=0;for(let i=0;i<40;i++){const s=t.map(l=>stroke(...l.map(([x,y])=>[40+x*30/14,20+y*30/14])).map(([x,y])=>[x+(rnd()-.5)*3,y+(rnd()-.5)*3]));if(row(...s)===want)ok++}assert(ok>=min,'zittrig '+want+': '+ok+'/40')}
shaky('1',P('1,4 5,0 5,14'),37)
shaky('-',P('0,5 10,5'),37)
shaky('3',[[...arc(4,3.5,4,3.5,200,450),...arc(4,10.5,4.5,3.5,270,520)]],30)
shaky('7',P('0,2 0,0 9,0 4,14'),37)

console.log('fix-gesten: alle Prüfungen bestanden')
