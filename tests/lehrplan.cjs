// Lehrplanfilter: Zuordnung und Seite ohne Browser: node tests/lehrplan.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},focus(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const t=s=>JSON.parse(vm.runInContext('JSON.stringify('+s+')??"null"',ctx))
const page=(grade='',area='')=>{vm.runInContext('Object.assign(planFilter,'+JSON.stringify({grade,area})+');planPage()',ctx);return elements['#root'].innerHTML}
const count=(html,needle)=>html.split(needle).length-1
const areas=t('planAreas()')
assert.deepEqual(areas,['M7 1','M7 3','M8 2','M8 3','M8 4','M8 6','M9 1','M9 2.1','M9 2.2'])
assert(t('menus9.nav.Unterricht').some(([l,v])=>l==='Lehrplan'&&v==='plan'))

// Jede Lernkarte hat einen Eintrag; wo die Karte selbst einen gültigen Code nennt, stimmt er überein
const cards=t('planCards'),meta=t('lessonMeta')
assert.equal(cards.length,t('lessons.length'))
cards.forEach((code,i)=>{
 const own=meta[i][0].split(' · ')[0]
 if(areas.includes(own))assert.equal(code,own,'Karte '+i)
 else assert.deepEqual([i,code],i===0?[0,'']:[11,'M9 2.1'])
})

// Jeder Inhalt erscheint genau einmal, ungefiltert und über die Lernbereiche verteilt
const all=page(),ways=t('wayTasks'),texts=t('txtTasks'),lessons=t('lessons'),topics=t('bankTopics'),items=t('bankItems')
for(const html of [all,areas.map(a=>page('',a)).join('')]){
 for(const q of ways)assert.equal(count(html,'(\''+q.id+'\')'),1,q.id)
 for(const q of texts)assert.equal(count(html,'txtOpen(\''+q.id+'\')'),1,q.id)
 for(const k of Object.keys(topics))assert.equal(count(html,'planBank(\''+k+'\')'),1,k)
}
lessons.forEach((l,i)=>assert.equal(count(all,'loadLesson('+i+')'),1,l[0]))
// Zähler der Sammlung
for(const k of Object.keys(topics)){const n=items.filter(q=>q.topic===k).length;assert(page('',topics[k][1]).includes(topics[k][2]+' <small>'+n+' Aufgaben</small>'),k)}

// Filter
for(const g of ['7','8','9']){
 const html=page(g)
 assert.deepEqual([...html.matchAll(/data-code="([^"]*)"/g)].map(m=>m[1]),areas.filter(a=>a.startsWith('M'+g)))
}
assert.equal(count(page('8','M7 1'),'data-code='),4,'unpassender Lernbereich wird verworfen')
assert.equal(t('planFilter.area'),'')
assert(page('','M8 3').includes('Textaufgaben: hier noch nichts.'))
assert(page('','M8 3').includes('Lernkarten: hier noch nichts.'))
vm.runInContext('planCards.fill("M7 1");bankItems.length=0;wayTasks.length=0;txtTasks.length=0',ctx)
assert(page('','M9 1').includes('Zu diesem Lernbereich gibt es noch nichts.'))
console.log('lehrplan: PASS')
