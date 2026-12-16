const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true, reducedMotion:'reduce'});
 p.setDefaultTimeout(4500);const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('console',e=>{if(e.type()==='error')console.log('console',e.text())});
 const url=pathToFileURL(path.resolve('..','The 250th Housing.html')).href;
 const snap=async n=>p.screenshot({path:'simple'+n+'.png',fullPage:true});
 await p.goto(url);await p.waitForSelector('.truck');await p.evaluate(()=>document.fonts.ready);
 const screen=async i=>{
  assert.equal(await p.evaluate(()=>page),i-1);
  assert.equal(await p.locator('button,dialog,input,a,select').count(),2);assert.ok(await p.isVisible('#database'));assert.ok(await p.isVisible('#evidence'));
  assert.ok((await p.locator('#module').innerText()).toLowerCase().includes('module'));
  const [ww,hh]=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]);
  if(ww>p.viewportSize().width||hh>p.viewportSize().height)console.log(p.viewportSize().width,i,ww,hh);
  assert.ok(ww<=p.viewportSize().width);
 };
 for(let i=1;i<=9;i++){
  await screen(i);await snap(i);
  await p.click('#evidence');await p.waitForSelector('.proofSheet');assert.ok((await p.locator('.proofSheet').innerText()).length>120);
  if(i===3)assert.equal(await p.locator('.proofSheet tbody tr').count(),44);
  if(i===5)assert.ok((await p.locator('.proofSheet').innerText()).includes('failed recheck'));
  if(i===6)assert.ok((await p.locator('.proofSheet').innerText()).includes('84.59'));
  if(i===8)assert.ok((await p.locator('.proofSheet').innerText()).includes('420'));
  if([3,5,6,8].includes(i))await snap('evidence'+i);
  await p.click('#evidence');await screen(i);
  if(i===5){
   await p.click('#database');await p.waitForSelector('#dbRecord');
   const record=()=>p.locator('#dbRecord').innerText();
   assert.match(await record(),/165 µm/);await snap('db');
   await p.click('[data-housing="0329"]');assert.match(await record(),/On pickup list/);
   await p.fill('#findID','600');await p.press('#findID','Enter');assert.match(await record(),/Waiting at machining/);
   await p.click('[data-housing="proto-02"]');assert.match(await record(),/Prototype sample/);
   await p.fill('#findID','bad id');await p.press('#findID','Enter');assert.match(await record(),/No matching/);
   await p.click('#tableTab');assert.match(await p.locator('#dbRange').innerText(),/250 rows/);
   await p.click('#later');assert.match(await p.locator('#dbRange').innerText(),/13–24/);
   await p.click('#earlier');
   for(const option of await p.locator('#dbObject option').allTextContents()){
    await p.selectOption('#dbObject',{label:option});
    assert.ok((await p.locator('#definition').textContent()).includes('CREATE'));
   }
   await p.selectOption('#dbObject',{label:'recheck_priority · view'});await snap('tables');
   await p.fill('#dbSearch','0326');assert.equal(await p.locator('#dbTable tbody tr').count(),1);
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('#saveDB')]);
   if(process.env.CHECK_EXPORT)await download.saveAs(process.env.CHECK_EXPORT);
   assert.equal(await p.evaluate(()=>total()),250);
   await p.click('#traceTab');await p.click('#database');await screen(i);
   await p.keyboard.press('d');await p.click('#evidence');await p.waitForSelector('.proofSheet');
   assert.ok((await p.locator('#space').innerText()).includes('release_gate'));
   await p.keyboard.press('Escape');await screen(i)
  }
  if(i===3)assert.deepEqual(await p.evaluate(()=>checks.map(x=>[x.part_id,x.margin_um])),[[329,1],[326,5]]);
  if(i===5)assert.equal(await p.evaluate(()=>total()),250);
  if(i===8)assert.deepEqual(await p.locator('.lane .num').allTextContents(),['314','337','364','396']);
  if(i<9)await p.keyboard.press('ArrowRight')
 }
 await p.keyboard.press('Home');await p.mouse.click(960,410);await screen(2);await p.mouse.click(70,490);await screen(1);
 await p.keyboard.press('End');await screen(9);await p.keyboard.press('ArrowLeft');await screen(8);
 for(const [width,height] of [[420,885],[760,920],[900,670],[1536,864]]){
  await p.setViewportSize({width,height});
  for(let i=1;i<=9;i++){
   await p.evaluate(i=>go(i-1),i);await screen(i);
   if(width===420&&i===5){
    await p.click('#database');await snap('phoneDB');assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.click('#tableTab');assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.keyboard.press('Escape');await screen(i);
   }
   if(width===420){
    await p.keyboard.press('e');assert.ok(await p.isVisible('.proofSheet'));assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),'evidence width '+i);await p.keyboard.press('Escape');
   }
   if(width===420&&[3,5,7,8,9].includes(i))await snap('phone'+i)
  }
 }
 if(process.argv[2]!=='quick'){
 await p.setViewportSize({width:1280,height:720});await p.emulateMedia({reducedMotion:'no-preference'});
 await p.goto(url+'?scene=7');await p.waitForSelector('.factory');await p.waitForTimeout(2820);await snap('factory');
 assert.ok(!(await p.locator('#actionLine').innerText()).includes('B is ready'));
 await p.waitForTimeout(4210);assert.ok((await p.locator('#actionLine').innerText()).includes('B is ready'));
 const t=Date.now();await p.keyboard.press('ArrowRight');await p.waitForTimeout(2100);await snap('mid');await p.waitForFunction(()=>document.querySelector('#val3').textContent==='396');
 console.log('Race finished',Date.now()-t);await p.keyboard.press('r');assert.equal(await p.locator('#val3').innerText(),'0');await p.keyboard.press('ArrowRight');await screen(9);
 }
 await p.goto(url+'#10');await p.waitForSelector('.s9');
 await p.keyboard.press('Home');await screen(1);
 assert.deepEqual(errors,[]);console.log('Pitch checks passed')
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
