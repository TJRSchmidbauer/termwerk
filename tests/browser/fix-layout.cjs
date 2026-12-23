// Barrierefreiheit, Touch und Layout. Braucht Playwright: node tests/browser/fix-layout.cjs [Name ...]
const {chromium}=require('playwright'),assert=require('assert'),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href
const checks={}

async function open(browser,width=1280,height=800,touch=false){
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch})
 context.setDefaultTimeout(6000)
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url)
 page.done=async()=>{assert.deepEqual(errors,[]);await context.close()}
 return page
}

// 1
checks.lernspuren=async browser=>{
 for(const answer of ['dismiss','accept']){
  const page=await open(browser);let asked=0
  page.on('dialog',d=>{asked++;return d[answer]()})
  await page.evaluate(()=>{state.records=[{topic:'eq',event:1,time:1}];save();go('teacher')})
  await page.getByRole('button',{name:'Lernspuren löschen'}).click()
  assert.equal(asked,1,'Rückfrage')
  const count=answer==='accept'?0:1
  assert.equal(await page.evaluate(()=>state.records.length),count)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('termwerk-v1')).records.length),count)
  await page.done()
 }
}

// 2
checks.schmal=async browser=>{
 for(const width of [320,339,390]){
  const page=await open(browser,width,640,true)
  const r=await page.evaluate(()=>{const body=document.querySelector('.current .stepbody'),five=[...body.querySelectorAll('[data-side=h] .node')].pop(),q=five.getBoundingClientRect()
   return {need:body.scrollWidth,have:body.clientWidth,hit:five.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))}})
  assert.ok(r.need<=r.have&&r.hit,width+': '+JSON.stringify(r))
  for(const title of ['Zeilenmenü','Befehlsstrich schreiben'])await page.locator('.current [title="'+title+'"]').click({trial:true})
  await page.done()
 }
}

// 3
const sheet=(page,src)=>page.evaluate(src=>{const b=mathblock(src,40,30);state.blocks=[b];state.tipDone=true;active=b.id;render()},src)
const lastLine=page=>page.evaluate(()=>estr(last(state.blocks[0]).e).replace(/\s/g,''))
const kb=(page,path,op=false)=>page.locator('.current [data-kb]['+(op?'data-op':'data-path')+'="'+path+'"]').first()
checks.tastatur=async browser=>{
 const page=await open(browser)
 await sheet(page,'3+4=x')
 await page.locator('.grip').focus()
 let found=false
 for(let i=0;i<8&&!found;i++){await page.keyboard.press('Tab');found=await page.evaluate(()=>!!document.activeElement.dataset.kb)}
 assert.ok(found,'Tab erreicht die Rechnung')
 // Rechenzeichen: Enter rechnet, der Fokus bleibt auf dem Blatt
 await kb(page,'l',true).press('Enter')
 assert.equal(await lastLine(page),'7=x')
 assert.ok(await page.evaluate(()=>!!document.activeElement.dataset.kb),'Fokus nach dem Rechnen')
 // Vergleichszeichen: Seiten tauschen
 await page.locator('.current [data-kb][data-rel]').press('Enter')
 assert.equal(await lastLine(page),'x=7')
 // Term wählen, Ziel wählen
 await sheet(page,'x+1=5')
 await kb(page,'lb').press('Enter')
 assert.equal(await page.evaluate(()=>selected?.path),'lb')
 // größere Einheit
 await kb(page,'lb').press('ArrowUp')
 assert.equal(await page.evaluate(()=>selected?.path),'l')
 await page.keyboard.press('Escape')
 await kb(page,'lb').press('Enter')
 await page.evaluate(()=>beginTap())
 await kb(page,'h').press('Enter')
 assert.match(await lastLine(page),/^x\+1-1=5-1$|^x=5-1$|^x=4$/)
 // Die Rechnung ist ein einziger Tab-Halt, die Pfeiltasten wechseln die Stelle
 await page.evaluate(()=>{state.blocks=[1,2,3].map(i=>mathblock(i+'+x=5',40,30+200*i));active=state.blocks[0].id;render()})
 const stops=()=>page.evaluate(()=>[...document.querySelectorAll('.block')].map(el=>el.querySelectorAll('[data-kb][tabindex="0"]').length))
 assert.deepEqual(await stops(),[1,0,0])
 await kb(page,'la').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight')
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.path),'lb')
 await page.keyboard.press('ArrowLeft')
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.op),'l')
 assert.deepEqual(await stops(),[1,0,0])
 // eine andere Rechnung: Enter auf ihrem Griff
 await page.locator('.grip').nth(2).press('Enter')
 assert.equal(await page.evaluate(()=>!!document.activeElement.dataset.kb&&document.activeElement.closest('.block').dataset.id===state.blocks[2].id&&active===state.blocks[2].id),true)
 assert.deepEqual(await stops(),[0,0,1])
 // Griff: Pfeiltasten
 await sheet(page,'x+1=5')
 const at=()=>page.evaluate(()=>[state.blocks[0].x,state.blocks[0].y])
 const [x,y]=await at()
 await page.locator('.grip').press('ArrowRight');await page.locator('.grip').press('Shift+ArrowDown')
 assert.deepEqual(await at(),[x+10,y+50])
 assert.ok(await page.evaluate(()=>document.activeElement.matches('.grip')))
 assert.equal(await page.locator('.block').evaluate(e=>e.style.left),x+10+'px')
 await page.done()
}

// 4
checks.menues=async browser=>{
 const page=await open(browser)
 const inside=sel=>page.evaluate(sel=>!!document.activeElement.closest(sel),sel)
 const focused=()=>page.evaluate(()=>document.activeElement.getAttribute('aria-label')||document.activeElement.textContent)
 for(const name of ['Lernen','Datei','Werkzeuge']){
  const trigger=page.locator('header .i6[aria-label="'+name+'"]')
  assert.equal(await trigger.getAttribute('aria-expanded'),'false',name)
  await trigger.press('Enter')
  assert.ok(await inside('#pop6'),name+': Fokus im Menü')
  assert.equal(await trigger.getAttribute('aria-expanded'),'true',name)
  assert.equal(await page.locator('#pop6').getAttribute('aria-label'),name)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#pop6').count(),0)
  assert.equal(await focused(),name)
  assert.equal(await trigger.getAttribute('aria-expanded'),'false')
 }
 // Tab am Ende schließt und kehrt zum Auslöser zurück
 await page.locator('header .i6[aria-label="Datei"]').press('Enter')
 await page.locator('#pop6 button:visible').last().focus();await page.keyboard.press('Tab')
 assert.equal(await page.locator('#pop6').count(),0);assert.equal(await focused(),'Datei')
 // Dialog aus dem Menü: Rückkehr zum Auslöser
 await page.locator('header .i6[aria-label="Datei"]').press('Enter')
 await page.locator('#pop6').getByRole('button',{name:'Umbenennen'}).press('Enter')
 await page.locator('#modal[open]').waitFor();await page.keyboard.press('Escape')
 assert.equal(await focused(),'Datei')
 // Befehlsstrich
 const bar=page.locator('.current .command10')
 await bar.press('Enter')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'cmd10input')
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#command10panel').count(),0)
 assert.ok(await page.evaluate(()=>document.activeElement.matches('.command10')))
 // auch mit der Maus geöffnet schließt Escape, der Fokus wandert dabei nicht ins Feld
 await page.evaluate(()=>document.activeElement.blur())
 await bar.click();assert.notEqual(await page.evaluate(()=>document.activeElement.id),'cmd10input')
 await page.keyboard.press('Escape');assert.equal(await page.locator('#command10panel').count(),0)
 // Termmenü: größere Einheit per Tastatur
 await sheet(page,'x+1=5')
 await kb(page,'lb').press('Enter')
 assert.ok(await inside('#pop6'))
 await page.locator('#pop6').getByRole('button',{name:'Größere Einheit'}).press('Enter')
 assert.equal(await page.evaluate(()=>selected.path),'l')
 assert.ok(await inside('#pop6'))
 await page.keyboard.press('Escape')
 assert.ok(await page.evaluate(()=>!!document.activeElement.closest('.current')))
 await page.done()
}

// 5
checks.ansicht=async browser=>{
 const page=await open(browser)
 const on=()=>page.evaluate(()=>[document.activeElement.tagName,document.activeElement.textContent.slice(0,40)])
 const menu=async(name,entry)=>{await page.locator('header .i6[aria-label="'+name+'"]').press('Enter');await page.locator('#pop6').getByRole('button',{name:entry,exact:true}).press('Enter')}
 await menu('Lernen','Aufgaben')
 assert.deepEqual(await on(),['H1','Aufgabensammlung'])
 await page.locator('header .i6[aria-label="Zum Blatt"]').press('Enter')
 assert.equal((await on())[0],'H1')
 await page.evaluate(()=>go('texts'));assert.deepEqual(await on(),['H1','Textaufgaben'])
 await page.locator('.txt-card button').first().press('Enter')
 const title=await page.locator('#root h1').textContent()
 assert.deepEqual(await on(),['H1',title.slice(0,40)])
 await page.evaluate(()=>go('app'));assert.deepEqual(await on(),['H1','App und Sicherung'])
 await page.evaluate(()=>go('ways'))
 await page.locator('.way-card button').first().press('Enter')
 assert.notEqual((await on())[0],'BODY','Rechenweg-Aufgabe')
 // Neuzeichnen derselben Seite verschiebt den Fokus nicht
 await page.evaluate(()=>{closeModal();go('settings')})
 const box=page.locator('.settingsrow input[type=checkbox]').first();await box.focus();await page.evaluate(()=>render())
 assert.notEqual((await on())[0],'H1')
 await page.done()
}

// 6
checks.formeln=async browser=>{
 for(const width of [320,1280]){
  const page=await open(browser,width,800)
  await page.evaluate(()=>go('formulas'))
  for(const name of ['Mitternachtsformel','p-q-Formel']){
   const card=page.locator('#formgrid article').filter({hasText:name}),shown=card.locator('.formulaPreview')
   assert.ok(!/sqrt|\^|\//.test(await shown.textContent()),name+': '+await shown.textContent())
   assert.equal(await shown.locator('.frac').count()>0&&await shown.locator('.rad').count(),1,name)
   assert.ok((await shown.textContent()).includes('±'))
   assert.ok(await shown.evaluate(e=>e.scrollWidth<=e.clientWidth||getComputedStyle(e).overflowX!=='visible'),name+' passt')
   if(process.env.SHOTS)await card.screenshot({path:path.join(process.env.SHOTS,name+'-'+width+'.png')})
  }
  await page.locator('#formgrid article').filter({hasText:'p-q-Formel'}).getByRole('button',{name:'Auf Blatt'}).click()
  assert.equal(await page.locator('.block textarea').last().inputValue(),'p-q-Formel\nx = −p/2 ± √((p/2)² − q)')
  await page.done()
 }
}

// 7
// Wirklich treffbare Fläche: 40 × 40 px um die Mitte gehören zum Element
const small=(page,selector)=>page.evaluate(selector=>[...document.querySelectorAll(selector)].filter(el=>el.offsetParent).flatMap(el=>{
 el.scrollIntoView({block:'center',inline:'center'})
 const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
 const miss=[[-19.5,0],[19.5,0],[0,-19.5],[0,19.5]].filter(([dx,dy])=>{const hit=document.elementFromPoint(x+dx,y+dy);return !(hit&&el.contains(hit))})
 return miss.length?[(el.title||el.textContent||el.id||el.tagName).slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' '+JSON.stringify(miss)]:[]
}),selector)
checks.ziele=async browser=>{
 for(const width of [320,360,390,768]){
  const page=await open(browser,width,800,true)
  await page.evaluate(()=>{state.tipDone=true;render()})
  assert.deepEqual(await small(page,'.blockhead button,.current~button,.step.current>button'),[],width+' Blatt')
  assert.ok(await page.evaluate(()=>{const b=document.querySelector('.current .stepbody');return b.scrollWidth<=b.clientWidth}),width+' Startgleichung sichtbar')
  for(const [view,selector] of [['physics','.viewpage button'],['teacher','.maker input:not([type=checkbox]),.maker select'],['models','.viewpage input:not([type=checkbox]):not([type=radio])'],['square','.viewpage input']]){
   await page.evaluate(v=>go(v),view)
   assert.deepEqual(await small(page,selector),[],width+' '+view)
  }
  await page.evaluate(()=>go('settings'))
  const row=page.locator('.settingsrow').filter({has:page.locator('input[type=checkbox]')}).first(),box=row.locator('input'),before=await box.isChecked()
  await row.locator('label').tap()
  assert.equal(await box.isChecked(),!before,width+' Beschriftung schaltet')
  assert.ok((await row.locator('label').boundingBox()).height>=40)
  assert.ok((await box.boundingBox()).width>=20)
  await page.done()
 }
}

// 8
// Felder brauchen eine Beschriftung (placeholder zählt nicht), Symbolknöpfe ein aria-label
const unnamed=page=>page.evaluate(()=>[...document.querySelectorAll('button,input:not([type=hidden]):not([type=file]),select,textarea,dialog[open]')].filter(e=>e.getClientRects().length&&!e.closest('.keypad')).filter(e=>{
 const by=(e.getAttribute('aria-labelledby')||'').split(' ').map(id=>document.getElementById(id)?.textContent||'').join('')
 let name=e.getAttribute('aria-label')||by
 if(!name&&!e.matches('dialog'))name=[...(e.labels||[])].filter(l=>l.querySelector('input,select,textarea')===e||l.htmlFor===e.id&&e.id).map(l=>l.textContent).join('')
 if(!name&&e.matches('button'))name=e.textContent
 if(e.matches('button'))return !/[\p{L}\p{N}]/u.test(name)&&!['+','−','·',':'].includes(name.trim())
 return !name.trim()
}).map(e=>e.outerHTML.slice(0,110)))
checks.namen=async browser=>{
 const page=await open(browser)
 const bad={},look=async what=>{const list=await unnamed(page);if(list.length)bad[what]=list}
 await look('Blatt')
 for(const view of ['tasks','formulas','settings','teacher','models','training','learn','physics','square','sheet','next','texts','ways','app']){await page.evaluate(v=>go(v),view);await look(view)}
 await page.evaluate(()=>go('board'))
 for(const open of ['name6()','newBoard()','sysOpen()','addTerm()','addGraph()','help6()']){await page.evaluate(open);await look(open);assert.ok(await page.locator('#modal').getAttribute('aria-labelledby')||await page.locator('#modal').getAttribute('aria-label'),'Dialogname '+open);await page.evaluate(()=>closeModal())}
 await page.locator('header .i6[aria-label="Werkzeuge"]').click();await page.locator('#pop6').getByRole('button',{name:'Bedienung'}).count()
 await page.evaluate(()=>remove6())
 assert.deepEqual(bad,{})
 assert.equal(await page.getByRole('button',{name:'Zeilenmenü'}).count(),1)
 assert.equal(await page.getByRole('button',{name:'Entfernen',exact:true}).count(),1)
 assert.equal(await page.getByRole('button',{name:'Zeile ändern',exact:true}).count(),1)
 assert.equal(await page.getByRole('button',{name:'Bearbeiten'}).count(),0,'kein zweiter Knopf „Bearbeiten“ auf dem Blatt')
 await page.done()
}

// 9
checks.ueberschriften=async browser=>{
 const page=await open(browser),bad={}
 const look=async what=>{
  await page.waitForTimeout(20)
  const levels=await page.evaluate(()=>[...document.querySelectorAll('#root h1,#root h2,#root h3,#root h4,#root h5,#root h6')].filter(e=>e.getClientRects().length).map(e=>+(e.getAttribute('aria-level')||e.tagName[1])))
  if(levels[0]!==1||levels.filter(n=>n===1).length!==1||levels.some((n,i)=>i&&n>levels[i-1]+1))bad[what]=levels.join('')
 }
 await look('Blatt')
 for(const view of ['tasks','formulas','settings','teacher','models','training','learn','physics','square','sheet','next','texts','ways','app','plan']){await page.evaluate(v=>go(v),view);await look(view)}
 await page.evaluate(()=>go('tasks'));await page.locator('#bank-topic').selectOption('eq');await look('tasks gefiltert')
 await page.evaluate(()=>go('texts'));await page.locator('.txt-card button').first().click();await look('Textaufgabe')
 assert.deepEqual(bad,{})
 assert.equal(await page.evaluate(()=>go('board')||1),1)
 assert.equal(await page.getByRole('heading',{level:1,name:'Arbeitsfläche'}).count(),1)
 await page.done()
}

// 10
const contrast=el=>{
 const rgb=c=>c.match(/[\d.]+/g).map(Number),lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
 let back=el,bg;do{bg=rgb(getComputedStyle(back).backgroundColor);back=back.parentElement}while(back&&bg[3]===0)
 const [a,b]=[lum(rgb(getComputedStyle(el).color)),lum(bg)].sort((x,y)=>y-x);return (a+.05)/(b+.05)
}
checks.kontrast=async browser=>{
 const page=await open(browser)
 await page.evaluate(()=>go('ways'));await page.evaluate(()=>wayStart(wayTasks.find(t=>t.format!=='fehlersuche').id))
 for(const el of await page.locator('.way-box summary').filter({visible:true}).all())assert.ok(await el.evaluate(contrast)>=4.5,'Hilfe '+await el.evaluate(contrast))
 assert.ok(await page.locator('.way-box summary').count()>0)
 await page.evaluate(()=>go('models'))
 for(const el of await page.locator('.ml-faded').all())assert.ok(await el.evaluate(contrast)>=4.5,'Modelle '+await el.evaluate(contrast))
 await page.done()
}

checks.nachbarn=async browser=>{
 for(const width of [375,390,430]){
  const page=await open(browser,width,800,true)
  for(const src of ['x^2+3x=10','(x+1)^2+4=8']){
   await sheet(page,src)
   const hidden=await page.evaluate(()=>{const all=[...document.querySelectorAll('.step.current .stepbody .node')],n=all.reduce((a,b)=>b.getBoundingClientRect().right>a.getBoundingClientRect().right?b:a),r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return hit&&(hit===n||n.contains(hit))?'':'rechtes Ende bei '+Math.round(r.right)+' px verdeckt von '+(hit?hit.className:'nichts')})
   assert.equal(hidden,'',width+' px: '+src)
  }
  await page.done()
 }
 const page=await open(browser,1280,800)
 await sheet(page,'x^2+3=12')
 const covered=await page.evaluate(()=>{const op=document.querySelector('.step.current .op'),r=op.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width*.2,r.top+r.height/2);return !op.contains(hit)&&hit!==op?hit.outerHTML.slice(0,80):''})
 assert.equal(covered,'','Hochzahl verdeckt das Rechenzeichen')
 await page.done()
}
;(async()=>{
 const browser=await chromium.launch(),failed=[]
 try{
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(checks)){
   try{await checks[name](browser)}catch(e){failed.push(name);console.error(name+': '+e.message+JSON.stringify(e.actual??'')+'\n'+(e.stack.match(/fix-layout\.cjs:\d+/)??''))}
  }
 }finally{await browser.close()}
 if(failed.length){console.error('fix-layout: FAIL '+failed.join(', '));process.exit(1)}
 console.log('fix-layout (Browser): PASS')
})()
