const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};closeModal=()=>{}")
const j=s=>{const r=t(`JSON.stringify(${s})`);return r===undefined?r:JSON.parse(r)}

// Menüs
assert(j('menus9.nav.Unterricht').some(([l,v])=>l==='Beamer'&&v==='beam'))
assert(j('menus9.file.Ansicht').some(([l,f])=>l==='Beamer'&&f==='beamOpen()'))

// Quellen: leeres Blatt, nur Notizen, Rechnungen vom Blatt
t("state.blocks=[]");assert.deepEqual(j('beamSources()'),{sheet:[],saved:[]})
t("state.blocks=[{id:'n',kind:'note',text:'x'},{id:'g',kind:'graph'}]");assert.deepEqual(j('beamSources().sheet'),[])
t("state.blocks=[mathblock('4(x-3)=28'),mathblock('4(x-3)=28'),mathblock('2x=8'),{id:'n',kind:'note',text:'x'}];var[a,b,c]=state.blocks;both(a,'div',N(4));both(a,'add',N(3));")
assert.equal(j('beamSources().sheet').length,3)
assert.equal(j('beamSources().sheet[0].steps').length,3)

// gemeinsame Startzeile
assert.equal(t("!!beamStart(beamSources().sheet.slice(0,2))"),true)
assert.equal(t("beamStart(beamSources().sheet)"),null)
assert.equal(t("!!beamStart(beamSources().sheet.slice(2))"),true)

// Nur aufgedeckte Zeilen stehen im HTML; der Befehl erscheint erst mit der Folgezeile
t("var w=beamSources().sheet[0]")
const rows=(base,shown)=>t(`beamRows(w,${base},${shown},new Set(),true)`)
const count=s=>(s.match(/class="beam-line"/g)||[]).length
assert.equal(count(rows(0,1)),1);assert(!rows(0,1).includes('bar9'));assert(!rows(0,1).includes('dividieren'))
assert.equal(count(rows(0,2)),2);assert(rows(0,2).includes(': 4'));assert(!rows(0,2).includes('+ 3'));assert(rows(0,2).includes('dividieren'))
assert.equal(count(rows(0,3)),3);assert(rows(0,3).includes('+ 3'))
// gemeinsame Startzeile oben: Spalte beginnt mit dem ersten Befehl
assert.equal(count(rows(1,1)),0);assert(!rows(1,1).includes(': 4'))
assert.equal(count(rows(1,2)),1);assert(rows(1,2).includes(': 4'))
// Begründungen: ausblendbar, Grundtexte entfallen, Schulschreibweise, escaped
assert(!t("beamRows(w,0,3,new Set(),false)").includes('dividieren'))
assert(!rows(0,3).includes('Start<'))
assert.equal(t("beamWhy({why:'Plus (sqrt(2)*x^2) - 1'},1)"),'Plus (√(2)·x²) − 1')
assert.equal(t("beamWhy({why:'Rechenoperation ausführen'},1)"),'')
assert.equal(t("beamWhy({why:'Start'},0)"),'')
assert(t("beamRows({steps:[{e:parse('x=1'),why:'<img src=x>'}]},0,1,new Set(),true)").includes('&lt;img'))
// hervorgehoben
assert(t("beamRows(w,0,3,new Set([1]),true)").includes('aria-pressed="true"'))

// Wege aus einem Link
const linked=items=>j(`beamLinked(shareEncode(${JSON.stringify(items)}))`)
const two=linked([{k:'r',l:[['4(x-3)=28',''],['4(x-3)/4=28/4',''],['x-3=7','']]},{k:'r',t:'Ü',l:[['x=1','']]},{k:'a',t:'T',p:'',s:['x=1'],h:''}])
assert.equal(two.length,2);assert.equal(two[0].steps.length,3);assert.equal(two[1].steps.length,1);assert.deepEqual(two[0].steps[1].command9.op,'div')
assert.throws(()=>linked([{k:'a',t:'T',p:'',s:['x=1'],h:''}]),e=>/kein Rechenweg/.test(e.message))
assert.throws(()=>t("beamLinked('nix')"),e=>/kein Link/.test(e.message))

// gespeicherte Rechenwege (Weg 1/2), kaputte Daten werden übergangen
const line=(s,why='Start')=>({e:j(`parse('${s}')`),why})
store['termwerk-rechenwege-v1']=JSON.stringify({v:1,tasks:{'eq-zwei-wege-klammer':{solved:true,found:false,ways:[
 {kinds:[],lines:[line(t("wayTask('eq-zwei-wege-klammer').start")),line('x=10','a')]},
 {kinds:[],lines:[{e:{l:{t:'boese'}},why:'x'}]}]},'gibt-es-nicht':{solved:true,found:false,ways:[{kinds:[],lines:[line('x=1')]}]}}})
const saved=j('beamSources().saved')
assert.equal(saved.length,1);assert(saved[0].title.endsWith('Weg 1'));assert.equal(saved[0].task,'eq-zwei-wege-klammer')

// QR-Code: gemeinsame Ausgangsaufgabe
t("var sh=beamSources().sheet")
assert.deepEqual(j('beamItem(sh.slice(0,2))'),{k:'a',t:'',p:'',s:['4·(x - 3) = 28'],h:''})
assert.equal(j('beamItem(sh)'),null)
assert.deepEqual(j('beamItem(beamSources().saved)'),{k:'w',id:'eq-zwei-wege-klammer'})
console.log('beamer: PASS')
