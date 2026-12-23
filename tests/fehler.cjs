// Typische Fehler erklären ohne Browser: node tests/fehler.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');const h=fs.readFileSync('index.html','utf8');const script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'')
const elements={};const fake=sel=>elements[sel]??={remove(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},closest(){return fake('card')},insertBefore(){},setAttribute(){},focus(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}}
const store={}
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx)
const run=s=>vm.runInContext(s,ctx),t=s=>JSON.parse(run('JSON.stringify('+s+')??"null"'))
const q=JSON.stringify
const line=(a,b)=>t(`typicalError(parse(${q(a)}),parse(${q(b)}))`)

const marks={minus:'Minus vor der Klammer',first:'nur den ersten Summanden',binom:'Mittelglied',unlike:'ungleichartige',side:'ohne Vorzeichenwechsel',divide:'nur einen Teil',flip:'das Zeichen stehen lässt'}
const positive=[
 ['minus','7-(x-3)','7-x-3'],['minus','5x-2(x+4)','5x-2x+8'],['minus','-(a-5)','-a-5'],['minus','-2(x-3)','-2x-6'],
 ['first','3(x+4)','3x+4'],['first','(2x-5)·4','8x-5'],['first','9x-3(x-4)','9x-3x+4'],
 ['binom','(x+4)^2','x^2+16'],['binom','(x-3)^2','x^2+9'],['binom','(x-3)^2','x^2-9'],['binom','(x+4)^2=x^2+40','x^2+16=x^2+40'],
 ['unlike','3x+4','7x'],['unlike','2a+3b','5ab'],['unlike','x^2+x','x^3·2'],['unlike','4x+3+2x','9x'],
 ['side','2x+3=11','2x=14'],['side','2x+3=11','x=7'],['side','5x=2x+12','7x=12'],
 ['divide','(6x+9)/3','2x+9'],['divide','3x+12=27','x+12=9'],
 ['flip','-3x<12','x<-4'],['flip','-2x+1>7','-2x>6 '.replace('>6','>6')&&'x>-3'],['flip','-3x<12','3x<-12'],
 ['first','3(x+4)=30','3x+4=30'],['first','4(x+2)<40','4x+2<40']
]
for(const [kind,a,b] of positive){
 const text=line(a,b)
 assert(text&&text.includes(marks[kind]),kind+': '+a+' → '+b+' = '+text)
 assert(/^Was passiert ist: .+\. Warum das nicht gilt: .+\d.+\.$/.test(text),text)
}
// Richtig, nur anders geschrieben, oder eine andere Ursache: keine Diagnose
const none=[
 ['3x+4+2x','5x+4'],['3x+4+2x','4+x·5'],['3(x+4)','12+3x'],['(x+4)^2','x^2+8x+16'],['7-(x-3)','10-x'],['(6x+9)/3','3+2x'],
 ['2x+3=11','x=4'],['2x+3=11','4=x'],['2x+3=11','2x=8'],['2x+3=11','4x=16'],['-3x<12','x>-4'],['-3x<12','-4<x'],['-3x<12','3x>-12'],['-3x<12','-12<3x'],
 ['3x+4','8x'],['3(x+4)','3x+11'],['2x+3=11','x=5'],['2x+3=11','x=100'],['x^2=4','x=2'],['1/x=2','x=2'],['sqrt(x^2)','x'],['2x=4','2x^2=4x'],['x+1','x+1=0'],['3x+4=2','x=±2']
]
for(const [a,b] of none)assert.equal(line(a,b),null,a+' → '+b)

// Zahlenprobe stimmt
assert(line('3(x+4)','3x+4').includes('für x = 2 hat der Ausgangsterm den Wert 18, deiner aber 10'))
assert(line('-3x<12','x<-4').includes('x = -5'.replace('-','−')),line('-3x<12','x<-4'))

// Keine Seite leerräumen: 3x+12+27=0 ist kein typischer Fehler
assert.equal(line('3(x+4)=27','x=-13'),null)
// Umgeformt oder Seiten vertauscht, x auf beiden Seiten: keine Aussage über das Zeichen
for(const [a,b] of [['x+3<2x+5','4x+10<2x+6'],['x+3<2x+5','2x+4<x+2'],['2x<6x','3x<x'],['x+1<2x','4x<2x+2']])assert.equal(line(a,b),null,a+' → '+b)
// Multipliziert statt dividiert: nie „nur einen Teil dividiert“
for(const [a,b] of [['x/2+3=7','x+3=14'],['x/4+2=5','x+2=20'],['0,5x+3=7','x+3=14'],['x/3+1=2','x+1=6'],['x/2+3<7','x+3<14']])assert.equal(line(a,b),null,a+' → '+b)
// Sammlung: bankCheck zeigt die Erklärung, richtige Antworten nie
const check=(id,value)=>{elements['#bank-answer-'+id]=undefined;const input=fake('#bank-answer-'+id);input.value=value;input.closest=()=>({querySelector:()=>fake('x')});run('bankCheck('+id+')');return elements['#bank-feedback-'+id].textContent}
const items=t('bankItems')
const term=items.find(i=>i.topic==='terms'&&i.afb===1) // 3x+4+2x-2
assert.equal(check(term.id,'5x+2'),'Richtig!');assert(check(term.id,'7x').includes(marks.unlike),check(term.id,'7x'))
assert(!check(term.id,'3x+2x+2').includes('Was passiert'))
const eqn=items.find(i=>i.topic==='eq'&&i.afb===1) // 2(x+3)=12
assert(check(eqn.id,'4,5').includes(marks.first),check(eqn.id,'4,5'));assert(!check(eqn.id,'17').includes('Was passiert'))
const ineq=items.find(i=>i.topic==='inequality'&&i.check)
const flipped=check(ineq.id,'x<'+ineq.check[1].slice(2))
assert(flipped.includes(marks.flip)&&/Ungleichung (nicht|aber nicht|\()|gehört/.test(flipped),flipped)
// Alle prüfbaren Aufgaben: das Sollergebnis, auch umgeschrieben, bekommt nie eine Diagnose
for(const item of items){
 if(!item.check)continue
 const [type,goal]=item.check,forms=[]
 if(type==='number')forms.push(String(goal),'('+goal*2+')/2',goal+'+0')
 if(type==='term'){const e=String(goal);forms.push(e,'0+'+e,'('+e+')·1','2('+e+')/2',e+'+x-x')}
 if(type==='relation'){const m=goal.match(/^x(.)(.*)$/),f={'<':'>','>':'<','≤':'≥','≥':'≤'}[m[1]];forms.push(goal,m[2]+f+'x','2x'+m[1]+'2·('+m[2]+')','-x'+f+'-('+m[2]+')')}
 for(const form of forms)assert.equal(t(`bankSlip(bankItems[${item.id}],${q(form)})`),null,item.title+' '+form)
}
// Geratene Zahlen: nur selten eine Diagnose
let guesses=0,hits=0
for(const item of items)if(item.check?.[0]==='number'&&item.topic==='eq')for(let w=-30;w<=30;w++){guesses++;if(t(`bankSlip(bankItems[${item.id}],${q(String(w))})`))hits++}
assert(hits/guesses<0.05,hits+' von '+guesses)

// Manuelle Zeile: diagnose nutzt die Erklärung, sonst die bisherige Meldung
assert(t('diagnose(parse("3(x+4)"),parse("3x+4"))').includes(marks.first))
// Ohne Treffer nur eine neutrale Meldung, nie eine ungeprüfte Ursache
const neutral='Dieser Schritt konnte nicht bestätigt werden. Vergleiche ihn noch einmal mit der Zeile davor.'
for(const [a,b] of [['3x+4','8x'],['x/2=3','x=5'],['-2x<6','x<7'],['3(x+1)=6','x=9'],['x^2=9','x=3'],['2x+3=7','2x=9'],['x+3<2x+5','4x+10<2x+6'],['x/2+3=7','x+3=14']])
 assert.equal(t(`diagnose(parse(${q(a)}),parse(${q(b)}))`),neutral,a+' → '+b)

// Zufall: viele richtige Umschreibungen ohne Diagnose, willkürliche falsche Antworten fast nie
let seed=1
const rnd=n=>(seed=(seed*48271)%2147483647)%n
const int=()=>rnd(19)-9||3
const lin=()=>int()+'x+('+int()+')'
const forms=[()=>lin(),()=>int()+'('+lin()+')',()=>lin()+'-('+lin()+')',()=>lin()+'-'+(2+rnd(7))+'('+lin()+')',()=>'('+lin()+')^2',()=>'('+lin()+')/'+(2+rnd(5)),()=>lin()+'+'+int()+'y',()=>int()+'x^2+'+lin()]
run(`var slipWrite=p=>{const ts=Object.entries(p).map(([k,n])=>'('+n.n+'/'+n.d+')'+[...k].map(v=>'·'+v).join(''));return ts.reverse().join('+')||'0'}`)
let correct=0,wrong=0,wrongHits=0
for(let i=0;i<1500;i++){
 const a=forms[rnd(forms.length)](),tidy=t(`slipWrite(poly(parse(${q(a)}).l))`)
 for(const b of [tidy,a+'+0','1·('+a+')','('+tidy+')+x-x']){assert.equal(line(a,b),null,a+' → '+b);correct++}
 const bad=tidy+'+('+int()+')x+('+int()+')';wrong++;if(line(a,bad))wrongHits++
 const r=['=','<','>','≤','≥'][rnd(5)],A=a.includes('^')||a.includes('y')?lin():a,C=lin(),e=A+r+C
 const k=2+rnd(5),f={'=':'=','<':'>','>':'<','≤':'≥','≥':'≤'}[r],m=int()
 for(const good of [C+f+A,A+'+'+m+r+C+'+'+m,k+'('+A+')'+r+k+'('+C+')','-'+k+'('+A+')'+f+'-'+k+'('+C+')',t(`slipWrite(poly(parse(${q(A)}).l))`)+r+t(`slipWrite(poly(parse(${q(C)}).l))`)]){assert.equal(line(e,good),null,e+' → '+good);correct++}
 const s=t(`slipSolve(poly(parse(${q(A)}).l),poly(parse(${q(C)}).l),${q(r)})`)
 if(s){const v='('+s.x.n+')/'+s.x.d;assert.equal(line(e,'x'+s.r+v),null,e+' gelöst');correct++
  wrong++;if(line(e,'x'+s.r+(rnd(61)-30)+'/'+(1+rnd(4))))wrongHits++}
}
assert(wrongHits/wrong<0.02,wrongHits+' von '+wrong)
console.log('fehler: PASS ('+correct+' richtige Umschreibungen, '+wrongHits+'/'+wrong+' Zufallsantworten mit Diagnose, geratene Zahlen '+hits+'/'+guesses+')')
