// Stufen ★ bis ★★★ ohne Browser: node tests/stufen.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},focus(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const run=s=>vm.runInContext(s,ctx),t=s=>JSON.parse(run('JSON.stringify('+s+')??"null"'))

// Jede Karte zeigt ihre Stufe neben dem AFB
for(const item of t('bankItems')){
 const card=run('bankCard(bankItems['+item.id+'])')
 assert(card.includes('AFB '+'I'.repeat(item.afb)+'<'),item.title)
 assert(card.includes('aria-label="Stufe '+item.afb+' von 3">'+'★'.repeat(item.afb)+'<'),item.title)
}
// Filter „Stufe“ zusätzlich zum AFB-Filter
const count=state=>{run('Object.assign(bankState,{query:"",grade:"",topic:"",afb:"",level:"",page:0},'+JSON.stringify(state)+');bankResults()');return elements['#bank-count'].textContent}
const n=f=>t('bankItems').filter(f).length
for(const level of [1,2,3])assert(count({level:String(level)}).endsWith('von '+n(q=>q.afb===level)+' Aufgaben'))
assert.equal(count({level:'1',afb:'2'}),'0 Aufgaben')
run('bankPage()');assert(elements['#root'].innerHTML.includes('id="bank-level"'));assert(elements['#root'].innerHTML.includes('id="bank-afb"'))
run('go=()=>{};planBank("eq")');assert.equal(t('bankState.level'),'')

// Nachfolger: gleiches Thema und Stufe, nie dieselbe Aufgabe, ungelöste zuerst
for(const item of t('bankItems'))for(const level of t('bankLevels("'+item.topic+'")')){
 const next=t('bankPick(bankItems['+item.id+'],'+level+')')
 const others=n(q=>q.topic===item.topic&&q.afb===level&&q.id!==item.id)
 assert.equal(!!next,others>0)
 if(next)assert(next.topic===item.topic&&next.afb===level&&next.id!==item.id)
}
const first=t('bankPick(bankItems[0],1).id');run('bankSolved.add('+first+')')
assert.notEqual(t('bankPick(bankItems[0],1).id'),first)
assert.equal(t('bankStepButton("Noch eine",undefined)'),'','kein toter Knopf')

// Lehrplan zeigt die Sterne je Thema
run('planFilter.grade="";planFilter.area="";planPage()')
const plan=elements['#root'].innerHTML
assert(plan.includes('aria-label="Stufe 1 von 3: 8 Aufgaben">★ 8<'))
assert(plan.includes('aria-label="Stufe 3 von 3: 1 Aufgabe">★★★ 1<'))
console.log('stufen: PASS')
