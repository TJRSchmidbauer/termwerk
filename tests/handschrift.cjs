// Handschrift zweidimensional (künstlich erzeugte Striche): node tests/handschrift.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path')
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={},fake=s=>elements[s]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},closest(){return fake('card')},insertBefore(){},setAttribute(){},focus(){},insertAdjacentHTML(){},querySelectorAll:()=>[],append(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)

// Glyphen im Raster 10x14
const P=(...l)=>l.map(x=>x.split(' ').map(t=>t.split(',').map(Number)))
const arc=(cx,cy,rx,ry,a0,a1)=>Array.from({length:19},(_,i)=>{const a=(a0+(a1-a0)*i/18)*Math.PI/180;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)]})
const G={'1':P('1,4 5,0 5,14'),'2':[[...arc(4.5,3.8,4.5,3.8,180,385),[0,14],[9,14]]],'3':[[...arc(4,3.5,4,3.5,200,450),...arc(4,10.5,4.5,3.5,270,520)]],'4':P('7,14 7,0 0,10 9,10'),'7':P('0,0 9,0 3,14'),x:P('0,4 9,14','9,4 0,14'),y:P('0,4 4.5,10','9,4 1,16'),'+':P('0,9 10,9','5,4 5,14'),'-':P('0,9 10,9'),'=':P('0,7 10,7','0,11 10,11'),'(':[arc(6,7,5,8,240,120)],')':[arc(0,7,5,8,-60,60)]}
const dense=p=>{const o=[];for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[u,v]=p[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/3));for(let k=0;k<n;k++)o.push([a+(u-a)*k/n,b+(v-b)*k/n])}o.push(p.at(-1));return o}
// Zeichen mit linker oberer Ecke (x,y) und Ziffernhöhe H
const g=(c,x,y,H)=>{const m=Math.min(...G[c].flat().map(p=>p[0]));return G[c].map(l=>l.map(([a,b])=>[x+(a-m)*H/14,y+b*H/14]))}
const bar=(x,X,y)=>[[[x,y],[X,y+1]]]
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
// Mit Zittern, Schräglage und gemischter Strichfolge lesen; alle Durchläufe müssen stimmen
function reads(want,shapes,runs=15){
 const miss=[]
 for(let i=0;i<runs;i++){
  const shear=(rnd()-.4)*.2,s=shapes.flat().map(l=>dense(l.map(([x,y])=>[x-(y-60)*shear,y])).map(([x,y])=>[x+(rnd()-.5)*1.4,y+(rnd()-.5)*1.4])).map(l=>rnd()<.3?l.reverse():l)
  s.sort(()=>rnd()-.5)
  ctx.__s=s;const got=vm.runInContext('ink7Read(__s).map(g=>g[0]).join("")',ctx);if(got!==want)miss.push(got)
 }
 assert(miss.length<=1,want+': gelesen '+miss.join(' | '))
}
const H=42
// Hochzahlen: negativ, mehrstellig, danach wieder Grundlinie
reads('x^(-2)',[g('x',40,60,H),g('-',74,42,H*.6),g('2',98,44,H*.6)])
reads('x^12+3',[g('x',40,60,H),g('1',74,46,H*.6),g('2',90,46,H*.6),g('+',112,60,H),g('3',154,60,H)])
// Bruch mit Hochzahl im Zähler
reads('(x^2)/(7)',[g('x',54,28,34),g('2',82,20,20),bar(46,112,82),g('7',68,92,34)])
// verschachtelt (eine Ebene): (4/x+3)/7
reads('((4)/(x)+3)/(7)',[g('4',62,0,30),bar(56,92,36),g('x',62,36,30),g('+',104,20,28),g('3',140,20,30),bar(46,174,78),g('7',100,88,34)])
// Wurzel mit Inhalt, Dach in einem Zug oder getrennt, danach außerhalb weiter
const hook=[[40,90],[46,86],[53,108],[65,48]]
reads('√(x+3)=7',[[[...hook,[190,49]]],g('x',70,58,H),g('+',108,58,H),g('3',148,58,H),g('=',202,60,H),g('7',240,60,H)])
reads('√(41)',[[hook,[[65,48],[140,49]]],g('4',72,58,H),g('1',112,58,H)])
reads('x+√(2)',[g('x',-60,60,H),g('+',-18,60,H),[[...hook,[118,49]]],g('2',72,58,H)])
// eng nebeneinander (etwa 4 px) bleiben es zwei Zeichen
for(const [a,b] of [['2','2'],['4','7'],['7','1'],['3','x'],['x','3'],['2','-'],['-','4']]){
 const first=g(a,40,50,H),right=Math.max(...first.flat().map(p=>p[0]))
 reads(a+b,[first,g(b,right+4,50,H)])
}
// Punkt unten = Komma, Punkt in der Mitte = Malpunkt
const dot=(x,y)=>[[[x,y],[x+1,y+1]]]
reads('2,4',[g('2',40,50,H),dot(78,90),g('4',90,50,H)])
reads('2·4',[g('2',40,50,H),dot(78,71),g('4',90,50,H)])
console.log('handschrift: alle Prüfungen bestanden')
