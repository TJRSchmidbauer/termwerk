// Neue Umformungen ohne Browser: node tests/umformen.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},closest(){return fake('card')},insertBefore(){},setAttribute(){},focus(){},insertAdjacentHTML(){},querySelectorAll:()=>[],append(){},scrollIntoView(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const run=s=>vm.runInContext(s,ctx),q=JSON.stringify
run(`function ops(src){const b=mathblock(src,0,0);return operations(last(b).e,'l').filter(o=>o.e).map(o=>[o.label,estr(o.e)])}`)
const ops=s=>Object.fromEntries(run(`ops(${q(s)})`))
const has=(src,label,want)=>{const got=ops(src);assert.equal(got[label],want,src+' '+label+': '+JSON.stringify(got))}
const none=(src,re)=>{const got=Object.keys(ops(src)).filter(k=>re.test(k));assert.deepEqual(got,[],src+': '+got)}

has('6x+9=0','Größten Faktor ausklammern','3·(2·x + 3) = 0')
has('x^2+3x=0','Größten Faktor ausklammern','x·(x + 3) = 0')
has('4x^2-8x=0','Größten Faktor ausklammern','4·x·(x - 2) = 0')
none('6x+7=0',/Faktor ausklammern/)
has('x^2+6x+9=0','Binomische Formel rückwärts','(x + 3)^2 = 0')
has('4x^2-12x+9=0','Binomische Formel rückwärts','(2·x - 3)^2 = 0')
has('x^2-9=0','Binomische Formel rückwärts','(x + 3)·(x - 3) = 0')
none('x^2+5x+9=0',/Binom/);none('x^2+9=0',/Binom/)
has('(2x+4)/(6x)=1','Mit 2 kürzen','(x + 2)/(3·x) = 1')
has('(6x+9)/3=1','Mit 3 kürzen','2·x + 3 = 1')
has('6x/9=1','Mit 3 kürzen','2·x/3 = 1')
none('(x+2)/2=1',/kürzen/);none('(x^2+x)/x=1',/kürzen/)
has('2/3=x','Mit 3 erweitern','3·2/(3·3) = x')
has('x/2+x/3=5','Auf den Hauptnenner 6 bringen','3·x/6 + 2·x/6 = 5')
has('x/2-1/4=5','Auf den Hauptnenner 4 bringen','2·x/4 - 1/4 = 5')
has('1/x+1/(2x)=3','Auf den Hauptnenner 2·x bringen','2·1/(2·x) + 1/(2·x) = 3')
has('3x/6+2x/6=5','Gleichnamige Brüche zusammenfassen','(3·x + 2·x)/6 = 5')
has('(x^2)^3=1','Potenz einer Potenz','x^6 = 1')
has('sqrt(12)=x','Teilweise die Wurzel ziehen','2·sqrt(3) = x')
none('sqrt(7)=x',/Wurzel ziehen/)
console.log('umformen: PASS')
