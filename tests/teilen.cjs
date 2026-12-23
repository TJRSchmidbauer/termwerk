const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');const h=fs.readFileSync('index.html','utf8');let script=h.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);save\(\);\s*$/,'');
let elements={};const fake=(sel)=>elements[sel]??=( {remove(){},insertAdjacentHTML(){},options:[],dataset:{},addEventListener(){},innerHTML:'',value:'',textContent:'',style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},querySelector(){return fake('child')},insertBefore(){},setAttribute(){},getContext(){return new Proxy({},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}});
const ctx={innerWidth:1000,window:{addEventListener(){}},console,btoa,atob,TextEncoder,TextDecoder,localStorage:{getItem:()=>null,setItem(){}},document:{head:{append(){}},querySelector:fake,querySelectorAll:()=>[],addEventListener(){},body:fake('body'),createElement:()=>fake('new')},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(script,ctx);const t=s=>vm.runInContext(s,ctx);
t("render=()=>{};save=()=>{};closeModal=()=>{}")
const call=(fn,...args)=>{ctx.args=args;const r=t(`JSON.stringify(${fn}(...args))`);return r===undefined?r:JSON.parse(r)}
const b64=o=>'#t1='+Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url')
const throwsText=(fn,re,what)=>assert.throws(fn,e=>re.test(e.message),what)

// Format: hin und zurück, Umlaute, €, ², Emojis, Angriffstexte bleiben Text
const evil="');alert(1);//<img src=x onerror=alert(2)>\"&"
const items=[
 {k:'a',t:'Äpfel für 3 € 🎉 x²',p:evil,s:['2x+1=5'],h:evil,g:'x=2',o:['sub','div']},
 {k:'a',t:evil,p:'',s:['y=x+2','2x+y=8'],h:''},
 {k:'w',id:'eq-zwei-wege-klammer'},
 {k:'x',id:'alter-hund'},
 {k:'r',t:'Weg ü',l:[['x=±3',evil],['sqrt(2)x≤-3/4','']]},
]
const code=call('shareEncode',items)
assert.match(code,/^#t1=[A-Za-z0-9_-]+$/)
assert.deepEqual(call('shareDecode',code),items)
assert.deepEqual(call('shareDecode','  https://example.org/a/index.html'+code+'\n'),items)
assert.deepEqual(JSON.parse(Buffer.from(code.slice(4),'base64url').toString()),{v:1,i:items})
// Basisadresse
assert.equal(call('shareLink',items),'https://tjrschmidbauer.github.io/Termwerkstatt/'+code)
ctx.location={protocol:'https:',origin:'https://schule.example',pathname:'/mathe/index.html',search:'?a=1',hash:'#x'}
assert.equal(call('shareLink',items),'https://schule.example/mathe/index.html'+code)
ctx.location={protocol:'file:',origin:'null',pathname:'/tmp/index.html',search:'',hash:''}
assert.equal(call('shareLink',items),'https://tjrschmidbauer.github.io/Termwerkstatt/'+code)
delete ctx.location

// Alle Ausdrücke der Sammlung und der Rechenwege bleiben nach parse gleich
const exprs=JSON.parse(t("JSON.stringify([...bankItems.flatMap(q=>q.starts),...wayTasks.flatMap(q=>[q.start,...(q.lines||[]),...(q.correction||[]),...(q.routes||[]).flat()])])"))
assert(exprs.length>200)
for(const s of exprs){
 const out=call('shareDecode',call('shareEncode',[{k:'r',l:[[s,'']]}]))[0].l[0][0]
 assert(t(`eq(parse(${JSON.stringify(out)}),parse(${JSON.stringify(s)}))`),s)
}
// shareExpr: Zeilen vom Blatt, auch Bruchzahlen, Dezimalzahlen und negative Zahlen
t("var norm=n=>!n||typeof n!=='object'?n:n.t==='group'?norm(n.a):n.t==='n'&&n.d!==1?(()=>{const x={t:'div',a:N(Math.abs(n.n)),b:N(n.d)};return n.n<0?{t:'neg',a:x}:x})():n.t==='div'&&n.a.t==='n'&&n.b.t==='n'?norm(num(n)):n.t==='neg'&&n.a.t==='n'?norm(N(-n.a.n,n.a.d)):Object.fromEntries(Object.entries(n).map(([k,v])=>[k,norm(v)]))")
const same=e=>t(`(()=>{const e=${e},s=shareExpr(e),f=parse(s),v=x=>JSON.stringify([x.r,norm(x.l),x.h&&norm(x.h)]);return v(e)===v(f)?'':s+' | '+v(e)+' | '+v(f)})()`)
for(const e of ["parse('0.8(x-10)=40')","parse('x/3+2=x/2-1')","{r:'=',l:B('mul',N(1,3),V('x')),h:N(-7,2)}","{r:'<',l:B('pow',N(-3),N(2)),h:B('sub',V('x'),N(-3))}",
 "{r:'=',l:B('mul',N(2),B('sub',V('x'),N(1))),h:B('div',N(5),N(4,5))}","{r:'=',l:V('x'),h:U('pm',N(3))}","{r:'≥',l:U('sqrt',B('add',V('x'),N(1))),h:neg(B('mul',N(2),V('x')))}","{r:null,l:B('pow',N(1,2),N(2))}","{r:'=',l:B('mul',V('x'),N(1,3)),h:B('mul',V('y'),B('div',V('x'),N(2)))}"])assert.equal(same(e),'',e)
for(const s of exprs)assert.equal(same(`parse(${JSON.stringify(s)})`),'',s)
t("var wk=mathblock('4(x-3)=28',0,0);state.blocks.push(wk);both(wk,'div',N(4));both(wk,'add',N(3))")
for(const i of [0,1,2])assert.equal(same(`wk.steps[${i}].e`),'')
assert.equal(t("shareExpr(parse('0.8x-8=40'))"),'0.8·x - 8 = 40')

// Aufgaben der Sammlung: nur Nummer und Prüfwert, mehrere zusammengefasst
const marks=JSON.parse(t('JSON.stringify(bankItems.map(shareMark))'))
assert.equal(marks.length,120);assert.equal(new Set(marks).size,120,'Prüfwerte eindeutig');assert(marks.every(f=>/^[0-9a-z]{5}$/.test(f)))
assert.equal(marks[0],'6iaum','Prüfwert bleibt über Fassungen gleich')
const bank=n=>marks.slice(0,n).map((f,i)=>({k:'b',n:i,f}))
assert.deepEqual(JSON.parse(t('JSON.stringify(shareBankItem(bankItems[7]))')),{k:'b',n:7,f:marks[7]})
const way={k:'w',id:'eq-zwei-wege-klammer'},mixed=[...bank(2),way,bank(3)[2]]
const wire=c=>JSON.parse(Buffer.from(c.slice(4),'base64url').toString())
assert.deepEqual(wire(call('shareEncode',mixed)),{v:1,i:[{k:'b',l:[[0,marks[0]],[1,marks[1]]]},way,{k:'b',l:[[2,marks[2]]]}]})
assert.deepEqual(call('shareDecode',call('shareEncode',mixed)),mixed)
assert.deepEqual(call('shareDecode',b64({v:1,i:[{k:'b',n:4,f:marks[4]}]})),[{k:'b',n:4,f:marks[4]}])
assert.equal(call('shareDecode',call('shareEncode',bank(30))).length,30)
throwsText(()=>call('shareEncode',bank(31)),/höchstens 30/)
throwsText(()=>call('shareDecode',b64({v:1,i:[{k:'b',l:bank(31).map(q=>[q.n,q.f])}]})),/höchstens 30/)
for(const q of [{k:'b'},{k:'b',n:-1,f:'abcde'},{k:'b',n:1.5,f:'abcde'},{k:'b',n:'1',f:'abcde'},{k:'b',n:1,f:'ab'},{k:'b',n:1,f:'ABCDE'},{k:'b',l:[]},{k:'b',l:[[1]]},{k:'b',l:'x'},{k:'b',l:[null]}])
 throwsText(()=>call('shareDecode',b64({v:1,i:[q]})),/ungültige/,JSON.stringify(q))
// Nummer passt nicht mehr: nach dem Prüfwert suchen, sonst unbekannt
const found=(n,f)=>t(`shareBankFind({n:${n},f:'${f}'})?.id??null`)
assert.equal(found(5,marks[5]),5);assert.equal(found(6,marks[5]),5);assert.equal(found(9999,marks[119]),119);assert.equal(found(5,'zzzzz'),null)
// Ein Blatt passt in einen Code: Version für 6, 12 und 30 Aufgaben (die längsten Nummern)
for(const [n,max] of [[6,10],[12,13],[30,20]]){
 const v=(t(`shareQR(shareLink(bankItems.slice(-${n}).map(shareBankItem))).size`)-17)/4
 console.log(n+' Aufgaben: Version '+v);assert(v<=max,n+': '+v)
}

// Jede Aufgabe der Sammlung passt einzeln in Link und Code
for(let i=0;i<t('bankItems.length');i++){const link=t(`shareLink([shareBankItem(bankItems[${i}])])`);assert(link.length<=1800,'Aufgabe '+i);assert(t(`shareQR(shareLink([shareBankItem(bankItems[${i}])])).size`)<=17+4*25,'Aufgabe '+i)}

// Grenzen und kaputte Daten
const message=fn=>{try{fn()}catch(e){return e.message}assert.fail('keine Meldung')}
const ok={k:'a',t:'T',p:'P',s:['x=1'],h:'H'}
const bad=[
 [],Array(31).fill(ok),[null],[5],[{k:'z'}],[{...ok,t:1}],[{...ok,t:'a'.repeat(401)}],[{...ok,p:'a'.repeat(401)}],[{...ok,h:undefined}],
 [{...ok,s:[]}],[{...ok,s:['x','x','x','x']}],[{...ok,s:'x=1'}],[{...ok,s:['x'+'+1'.repeat(100)]}],[{...ok,s:['alert("1")']}],[{...ok,s:['1/0']}],
 [{...ok,g:'x=2'}],[{...ok,g:'x=1'}],[{...ok,s:['x=1','y=1'],g:'x=1'}],[{...ok,o:[]}],[{...ok,o:['add','hack']}],[{...ok,o:'add'}],
 [{k:'w',id:5}],[{k:'w',id:'a'.repeat(81)}],[{k:'x',id:evil}],[{k:'r',l:[]}],[{k:'r',l:Array(41).fill(['x=1',''])}],[{k:'r',l:[['x=1']]}],[{k:'r',l:[[evil,'']]}],[{k:'r',l:[['x=1','a'.repeat(401)]]}],[{k:'r',t:5,l:[['x=1','']]}],
]
// Beim Empfang dieselbe genaue Meldung wie beim Erzeugen, nur die allgemeine heißt anders; nie Inhalt aus dem Link
for(const list of bad){
 const what=JSON.stringify(list).slice(0,80)
 const sent=message(()=>call('shareEncode',list)),got=message(()=>call('shareDecode',b64({v:1,i:list})))
 assert.equal(got,sent==='Diese Angaben lassen sich nicht teilen.'?'Der Link enthält ungültige Angaben.':sent,what)
 assert(!got.includes('alert'),what)
}
for(const [q,text] of [[{...ok,t:'a'.repeat(401)},'Ein Text ist länger als 400 Zeichen.'],[{...ok,s:['x'+'+1'.repeat(100)]},'Ein Ausdruck ist länger als 200 Zeichen.'],[{...ok,s:['1/0']},'Ein Ausdruck lässt sich nicht lesen.'],[{k:'r',l:Array(41).fill(['x=1',''])},'In einen Link passen höchstens 40 Zeilen.'],[{...ok,g:'x=1'},'Das Ziel passt nicht zum Startterm.']])
 assert.equal(message(()=>call('shareDecode',b64({v:1,i:[q]}))),text)
// Fremde Fehler aus dem Rechenkern kommen nie durch
t('globalThis.shareKeep=equivalent;equivalent=()=>{throw Error("alert(1) aus dem Kern")}')
assert.equal(message(()=>call('shareDecode',b64({v:1,i:[{...ok,s:['x+x'],g:'2x'}]}))),'Der Link enthält ungültige Angaben.')
t('equivalent=shareKeep')
// Langer Text ohne Link: sofort abgelehnt
const started=Date.now()
throwsText(()=>call('shareDecode','x'.repeat(2e5)),/kein Link/)
assert.deepEqual(call('shareDecode','x'.repeat(2e5)+' '+b64({v:1,i:[ok]})+' '+'y'.repeat(2e5)),[ok])
assert(Date.now()-started<2000,'zu langsam: '+(Date.now()-started))
// Mehr als 30: die Meldung nennt die Grenze, auch wenn der Link dabei lang wird
for(const many of [Array(31).fill({k:'w',id:'a'}),Array(31).fill(ok),Array(31).fill({...ok,h:'h'.repeat(60)})]){
 assert.equal(message(()=>call('shareEncode',many)),'In einen Link passen höchstens 30 Aufgaben.')
 assert.equal(message(()=>call('shareDecode',b64({v:1,i:many}))),'In einen Link passen höchstens 30 Aufgaben.')
}
// Erzeugen und Empfangen haben dieselbe Grenze: der ganze Link hat höchstens 1800 Zeichen
const home='https://tjrschmidbauer.github.io/Termwerkstatt/'
const sized=length=>{for(let base=0;base<400;base++)for(let extra=0;extra<8;extra++){
 const link=home+b64({v:1,i:[{k:'r',t:'t'.repeat(extra),l:[...Array(4).fill(['x=1','w'.repeat(base)]),['x=1','']]}]})
 if(link.length===length)return link
}}
let edges=0
for(let length=1790;length<=1806;length++){
 const link=sized(length);if(!link)continue
 const items=JSON.parse(Buffer.from(link.split('#t1=')[1],'base64url').toString()).i;edges++
 if(length<=1800){assert.equal(call('shareLink',items),link);assert.deepEqual(call('shareDecode',link),items);assert.deepEqual(call('shareDecode','Hier: '+link+' Viel Spaß'),items)}
 else{throwsText(()=>call('shareLink',items),/zu viel/);assert.equal(message(()=>call('shareDecode',link)),'Der Link ist zu lang.',''+length)}
}
assert(edges>8)
assert.equal(call('shareDecode',b64({v:1,i:Array(30).fill({k:'w',id:'a'})})).length,30)
assert.equal(call('shareDecode',b64({v:1,i:[{k:'r',l:Array(40).fill(['x=1',''])}]}))[0].l.length,40)
throwsText(()=>call('shareDecode',b64({v:2,i:[ok]})),/neueren Fassung/)
throwsText(()=>call('shareDecode','#t2=abc'),/neueren Fassung/)
for(const x of ['','hallo','#t1=','#t1=%%%','#t1=abc',code.slice(0,-7),code.slice(0,30),b64('null'),b64('[1]'),b64('{"v":"1","i":[]}'),b64({v:1,i:'x'}),'#t1='+Buffer.from([0xff,0xfe,0x7b]).toString('base64url')])
 throwsText(()=>call('shareDecode',x),/Link/,x.slice(0,50))
throwsText(()=>call('shareDecode',b64({v:1,i:[ok]})+'A'.repeat(20000)),/zu lang/)
throwsText(()=>call('shareLink',Array(12).fill({...ok,p:'a'.repeat(400)})),/zu viel/)
assert.equal(t('({}).polluted'),undefined)
call('shareDecode',b64('{"v":1,"i":[{"k":"w","id":"a","__proto__":{"polluted":1}}]}'))
assert.equal(t('({}).polluted'),undefined)

// QR-Code: Kapazität nach ISO 18004, Byte-Modus, Fehlerkorrektur M
const cap=[14,26,42,62,84,106,122,152,180,213,251,287,331,362,412,450,504,560,624,666,711,779,857,911,997]
const pool='Äpfel kosten 3 € und x² = 9 🎉 Löse! https://tjrschmidbauer.github.io/Termwerkstatt/#t1=eyJ2IjoxLCJpIjpb_-0123456789 '
const fill=bytes=>{let s='',n=0;for(const c of pool.repeat(12)){const l=Buffer.byteLength(c);if(n+l>bytes)break;s+=c;n+=l}return s+'.'.repeat(bytes-n)}
const texts=cap.flatMap((c,i)=>[fill(i?cap[i-1]+1:1),'a'.repeat(c)]).concat(cap.filter((c,i)=>i%5===0).map(fill))
assert(texts.length>=40)
const sums=[],seen=new Set
for(const s of texts){
 ctx.args=[s];const q=JSON.parse(t('JSON.stringify(shareQR(...args))')),n=Buffer.byteLength(s),v=cap.findIndex(c=>n<=c)+1
 assert.equal(q.size,17+4*v,'Version für '+n+' Bytes');assert.equal(q.modules.length,q.size);assert(q.modules.every(r=>r.length===q.size&&r.every(m=>m===0||m===1)))
 for(const [x,y] of [[0,0],[q.size-7,0],[0,q.size-7]])for(let i=0;i<7;i++){assert.equal(q.modules[y][x+i],1);assert.equal(q.modules[y+6][x+i],1);assert.equal(q.modules[y+i][x],1);assert.equal(q.modules[y+1][x+1+Math.min(i,4)],0)}
 assert.equal(q.modules[q.size-8][8],1)
 seen.add(v);sums.push(crypto.createHash('sha256').update(q.modules.map(r=>r.join('')).join('\n')).digest('hex').slice(0,12))
}
assert.equal(seen.size,25)
throwsText(()=>call('shareQR','a'.repeat(998)),/zu lang/)
throwsText(()=>call('shareQR','€'.repeat(333)),/zu lang/)
// Diese Codes wurden mit zwei unabhängigen Lesern (jsqr und zxing-cpp) gelesen
const proven=['964da5e031e5','6b14175a1f5a','1b5546c638cb','35cf38f85102','ac28cd75f3a2','31bb91ec0b9e','85e9b160e433','353a8f35e848','171a890be061','cabcac08bf75','dcecc04e1fa9','8e94b95d78e0','e6d34bf453f5','e2c80e80b235','cb28b0a27f61','e7a1ec9761ec','fbddeb796e74','1b7b323979f3','4aa024e1c448','15c53ebe74e5','c16c849dce60','9f58c10a41f5','fbc3eb2c9d59','fcc00dd96f06','20ec1c11394e','d3727349cfef','75e014cbd7fa','f86898210746','6e5e7ca6529c','929b362dcb7c','f52586cbb231','05f6ecd6230d','eb8bb101a72a','0b58a37af94a','28f9a26a5572','28b0259f2291','86435b943656','b900d1a6b923','7aff95d464da','d3a965de23f9','f27a8502e892','2f86c331d33f','6d6bbbaed9bb','7164117dce5f','7e35ee69d05c','f06aab2689c7','d3546e3fd34e','b53e99e15cf9','e7df1ef07e1b','913a6bd4daca','dbf8222d8ac3','77eef1b1b6fc','129ab52819b2','7c8a7822edaf','cac7c850ff5b']
if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(texts.map(s=>{ctx.args=[s];return {text:s,...JSON.parse(t('JSON.stringify(shareQR(...args))'))}})))
else assert.deepEqual(sums,proven)

const svg=call('shareSVG','Hallo')
assert.match(svg,/^<svg [^>]*viewBox="0 0 29 29"/);assert(svg.includes('fill="#fff"')&&svg.includes('fill="#000"'));assert(!svg.includes('Hallo</'))
console.log('PASS')
