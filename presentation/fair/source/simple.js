const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame,loop,original,alertData,initial,checks,queue,prep,scenarios,stationHistory,visits,held;
const screens=[
 ['The pickup','Module 1','Python generated the pilot data. SQLite counted the packed housings.',opening],
 ['Quality alert','Module 2','A SQLite JOIN matched inspection times to packed housing IDs.',incident],
 ['Recheck priority','Module 3','SQLite MIN() found the smallest gap. ROW_NUMBER() ranked the 44 holds.',priority],
 ['Independent inspection','Modules 2 + 4','SQLite linked both readings by housing ID and checked the fit limits.',recheck],
 ['Dispatch test','Module 4','A SQLite trigger blocked the insert. The app used ROLLBACK to restore the list.',swap],
 ['The bottleneck','Module 3','SQLite grouped visits by station (GROUP BY) and counted missing start times (IS NULL).',bottleneck],
 ['Proposed change','Modules 3 + 6b','SQLite AVG() estimated spare time. Python simulated the change.',proposal],
 ['Second shift','Module 6b','Python simulated 500 shifts per option. SQLite counted how often we reached 350.',race],
 ['The recommendation','Modules 5, 6a + 6b','SQLite and DuckDB checked the station totals. Python tested 500 shifts per option.',report]
];
const number=i=>String(i).padStart(2,'0');
const label=()=>'<div class="tag">'+number(page+1)+' &nbsp; / &nbsp; '+screens[page][0]+'</div>';
const ticketHead=(title,code)=>'<div class="row spread"><span class="type">'+title+'</span>'+mark(code)+'</div>';
const split=(left,right)=>'<div class="split"><div>'+label()+left+'</div><div class="ticket">'+right+'</div></div>';
const title=t=>'<h1>'+t+'</h1>', lead=t=>'<p class="lede">'+t+'</p>';
const unit=r=>r.specimen_id.slice(-4);
function opening(){
 return split('<h1 class="hero">The <em>250th</em><br>housing</h1>'+lead('You ordered 600 aluminium housings. Your truck is here for the first 250.')+
 '<div class="opening"><span class="num good">'+original+'</span><span class="type">Housings packed</span></div>',
 ticketHead('First pickup','Dispatch')+truck()+'<div class="row spread rule"><div><div class="num">250</div><div class="type">Due now</div></div><div class="stamp">Awaiting<br>signature</div></div>'+stub('Would you sign?'))
}
function incident(){
 const q=alertData;
 return split(title('One housing <em>short</em>')+lead('The gauge failed its final check. We held the packed housings it measured in the last hour.')+
 '<div class="math">'+stat(original,'Packed')+'<span>−</span>'+stat(q.packed,'Held')+'<span>=</span>'+stat(initial,'Cleared','good')+'</div>',
 '<div class="row spread"><span class="type">QC-01 &nbsp; / &nbsp; Fit gauge</span><span class="stamp red">Hold</span></div><h2>'+q.n+' inspections in one hour</h2>'+row('Already rejected',q.reject)+row('Still packing',q.n-q.reject-q.packed)+row('Packed and on hold',q.packed)+stub('Minutes 390–450'))
}
function priority(){
 const list=checks.map(r=>'<div class="reading"><strong>#'+r.priority+'</strong><b>'+unit(r)+'</b><span>'+r.original_fit+' µm<small>'+Math.max(r.original_fit,r.nearest_limit)+' − '+Math.min(r.original_fit,r.nearest_limit)+' = '+r.margin_um+' µm gap'+'</small></span></div>').join('');
 return split(title('Which two do we <em>recheck first?</em>')+lead('SQLite ranked all 44 by their gap to the nearest limit. We rechecked the two smallest gaps first because a small error could change the result.')+
 '<p class="note">0326 tied with 0365 at 5 µm. We inspected 0326 earlier.</p>',ticketHead('Inspection order','QC-02')+'<h2>Fit limits &nbsp; 80–160 µm</h2>'+list+stub('Smallest gap first'))
}
function recheck(){
 const list=checks.map(r=>'<div class="reading outcome"><b>'+unit(r)+'</b><span>'+r.original_fit+' → '+r.new_fit+' µm</span><strong class="'+(r.status==='eligible'?'green">Pass':'red">Fail')+'</strong></div>').join('');
 return split(title('<em>0329</em> completes the pickup')+lead('The second gauge cleared 0329. It also caught a problem with 0326, which measured 5 µm above the limit.')+
 trio(stat(total()+' / 250','Cleared','good'),stat(held,'Still on hold')),
 ticketHead('Independent gauge','QC-02')+'<h2>Original and new readings</h2>'+list+stub('Allowed range 80–160 µm'))
}
function swap(){
 const failed=checks.find(r=>r.status==='failed recheck');
 return split(title('Why did SQLite block <em>0326?</em>')+lead('We tried replacing 0329 with 0326. SQLite checked the latest result for 0326 before adding it. The failed recheck overruled the old pass label.')+
 '<p class="afterSwap good">The app restored all '+total()+' original IDs.</p>',
 ticketHead('Pickup list test','SQLite')+'<h2>0326 had a pass label</h2><div class="swap">'+
 row('Remove 0329','249 IDs left')+row('Scan 0326','Check latest result')+
 row('Recheck vs. limit','<span class="red">'+failed.new_fit+' µm &gt; '+failed.upper_limit+' µm</span>')+
 row('Add 0326?','<span class="red">No · failed recheck</span>')+
 row('Roll back','<span class="green">0329 restored</span>')+'</div>'+stub('250 approved IDs'))
}
function bottleneck(){
 const m=queue.find(r=>r.station==='machining');
 return split(title('Where did the line <em>slow down?</em>')+lead('We used SQLite to count arrivals with no start time at shift end. Only machining had a queue.')+
 '<p class="note">Blanks arrived every 45 seconds. Machining took about 70 seconds per housing.</p><div class="opening">'+stat(m.waiting,'Waiting at machining','good')+'</div>',
 ticketHead('End of shift one','Pilot 01')+'<h2>Queues by station</h2>'+table(['Station','Waiting'],queue.map(r=>[r.station[0].toUpperCase()+r.station.slice(1),r.waiting]),1)+stub('350 still due'))
}
function proposal(){
 const gap=prep.interval_s,p=Math.round(prep.prep);
 return '<div class="proposal"><div class="proposalMain">'+label()+title('Prepare <em>B</em> while A runs')+lead('Move the ticket check and staging to preparation. Keep the same crew and cutting speed.')+
 '<div id="floor"></div><p class="good" id="actionLine"></p></div>'+
 '<div class="ticket">'+ticketHead('Pilot average',prep.n+' parts')+'<h2>How much time is free?</h2>'+
 '<div class="row spread interval"><span>Time between blanks</span><b>'+gap+' s</b></div>'+
 '<div class="timeBar"><div style="width:'+100*p/gap+'%">'+p+' s prep</div><div>'+(gap-p)+' s free</div></div>'+
 '<h3>Why 5, 10 and 15 seconds?</h3><p>We tested five-second steps within the average gap. The next step, 20 seconds, would exceed it.</p>'+
 '<p class="caveat">We still need to time both tasks on the line.</p></div></div>'
}
function race(){
 const lanes=scenarios.map((r,j)=>'<div id="lane'+j+'" class="lane"><div><strong>'+(r.seconds?r.seconds+' s moved':'No change')+'</strong><span class="type">'+(70-r.seconds)+' s machining</span></div><div class="track"><i id="bar'+j+'"></i></div><div id="val'+j+'" class="num">0</div><div class="freq">'+r.hits+' / '+r.trials+'</div></div>').join('');
 return '<div class="raceView">'+label()+title('Can we deliver the other <em>350?</em>')+
 '<div class="row spread">'+lead('We tested each change across the same 500 simulated shifts. The bars replay one example.')+'<span id="clock"></span></div>'+
 '<div class="lanes"><div class="raceHead"><span>Setup</span><span>One simulated shift</span><span>Packed</span><span>Shifts ≥ 350</span></div>'+lanes+'</div>'+
 '<p id="raceNote" class="good"></p></div>'
}
function runRace(){
 const start=performance.now();
 function advance(now){
  const progress=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/4000));
  const seconds=Math.floor(progress*27000);
  scenarios.forEach((lane,i)=>{
   let lo=0,hi=lane.ticks.length;
   while(lo<hi){const j=(lo+hi)>>1;if(lane.ticks[j]<=seconds)lo=j+1;else hi=j}
   $('val'+i).textContent=lo;
   $('bar'+i).style.transform='scaleX('+(lo/420)+')';
   $('lane'+i).classList.toggle('reached',lo>=350)
  });
  $('clock').textContent=Math.floor(seconds/60)+' / 450 min';
  $('raceNote').textContent=progress===1?'10 s and 15 s reached 350 here. Only 15 seconds reached it in all 500 trials.':'The bars show one shift. The last column counts successes across 500 shifts per option.';
  if(progress<1)frame=requestAnimationFrame(advance)
 }
 advance(start)
}
function report(){
 const h=stationHistory,ten=scenarios.find(r=>r.seconds===10),best=scenarios.find(r=>r.seconds===15);
 return split(title('Test <em>15 seconds</em> on the line')+
 lead('Moving 10 seconds fell short in '+(ten.trials-ten.hits)+' of '+ten.trials+' simulations. Moving 15 seconds met the 350-housing target every time.')+
 '<p class="note">We can release 250 now. Before promising the other 350, time both tasks and verify quality on the line.</p>',
 ticketHead('Second shift','Simulation')+'<h2>Shifts reaching 350</h2>'+
 '<div class="wins">'+[ten,best].map(t=>'<div><div class="row spread"><strong>'+t.seconds+' s moved</strong><b>'+t.hits+' / '+t.trials+'</b></div><div class="winBar"><i style="width:'+(t.hits*100/t.trials)+'%"></i></div></div>').join('')+'</div>'+
 '<p class="note">On the original line, all '+h.n+' baseline simulations ended with '+h.lo+'–'+h.hi+' waiting at machining.</p>'+stub('Trial recommended'))
}
// Replay the demonstration in an isolated database. Each screen reads a verified stage of the same shift.
function loadPilot(engine){
 db=new engine.Database();db.exec(bundle.sql);db.exec('PRAGMA foreign_keys=ON;CREATE TABLE audit(seq INTEGER PRIMARY KEY,event TEXT NOT NULL);');
 guard(!ask('PRAGMA foreign_key_check').length,'Invalid input');
 original=scalar("SELECT count(*) FROM release_check WHERE status='eligible'");
 hold();initial=total();
 alertData=one("SELECT COUNT(*) n,SUM(packed) packed,SUM(original_quality='fail') reject FROM release_check WHERE exposed=1");
 for(const r of ranked()){const id=unit(r);inspect(id);inspect(id)}
 checks=ranked();held=scalar("SELECT COUNT(*) FROM recheck_priority WHERE status='hold'");
 guard(original===293&&initial===249&&held===42&&total()===250,'Review failed');
 rollbackTest();compare();validateIDs();
 prep=one(prepSQL);
 visits=scalar('SELECT COUNT(*) FROM operation');
 queue=ask("SELECT * FROM station_report ORDER BY CASE station WHEN 'preparation' THEN 1 WHEN 'machining' THEN 2 WHEN 'assembly' THEN 3 WHEN 'inspection' THEN 4 ELSE 5 END");
 stationHistory=one("SELECT min(waiting) lo,max(waiting) hi,count(*) n FROM history WHERE station='machining'");
 scenarios=trials().map(r=>({...r,ticks:ask('SELECT packed_s FROM finishes WHERE seconds=? ORDER BY packed_s',[r.seconds]).map(t=>t.packed_s)}));
 guard(scenarios.every(r=>r.ticks.length===r.example),'Trial results differ')
}
function go(i){
 if(i<0||i>=screens.length)return;
 cancelAnimationFrame(frame);clearTimeout(loop);page=i;
 setDatabase(false);setEvidence(false);$('evidence').blur();$('database').blur();
 const [,module,summary,view]=screens[i];
 $('counter').textContent=number(i+1)+' / '+screens.length;
 $('module').textContent=module;$('tool').textContent=summary;
 $('space').innerHTML='<div class="scene entering s'+(i+1)+'">'+view()+'</div>';
 if(view===proposal){
  const run=()=>{mountFactory(0);if(!reduced.matches)loop=setTimeout(run,10300)};
  run()
 }
 if(view===race)runRace();
 window.scrollTo(0,0);
 try{history.replaceState(null,'','#'+(page+1))}catch{}
}
function boot(engine){
 loadPilot(engine);
 const args=new URLSearchParams(location.search);
 const jump=Number(location.hash.slice(1))||Number(args.get('scene'))||1;
 go(Math.max(0,Math.min(screens.length-1,Math.trunc(jump)-1)));
 $('evidence').onclick=toggleEvidence;
 $('database').onclick=toggleDatabase;
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.key==='Escape'&&showingDatabase){go(page);e.preventDefault();return}
  if(e.target.closest('input,select,textarea,summary'))return;
  if(e.key.toLowerCase()==='d'){toggleDatabase();e.preventDefault();return}
  if(e.key.toLowerCase()==='e'||(e.key==='Escape'&&showingEvidence)){toggleEvidence();e.preventDefault();return}
  if(e.target.closest('button')&&['Enter',' '].includes(e.key))return;
  if(showingDatabase||showingEvidence)return;
  if(['ArrowRight','ArrowDown','PageDown','Enter',' '].includes(e.key))go(page+1);
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(e.key))go(page-1);
  else if(e.key==='Home')go(0);
  else if(e.key==='End')go(screens.length-1);
  else if(e.key.toLowerCase()==='r')go(page);
  else if(e.key.toLowerCase()==='f'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
  else return;
  e.preventDefault()
 });
 let origin;
 document.addEventListener('pointerdown',e=>{origin=!showingDatabase&&!showingEvidence&&!e.target.closest('button')&&e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
 document.addEventListener('pointercancel',()=>origin=null);
 document.addEventListener('pointerup',e=>{
  if(!origin||!e.isPrimary||e.button!==0||showingDatabase||showingEvidence||e.target.closest('button'))return;
  const dx=e.clientX-origin[0],dy=e.clientY-origin[1];origin=null;
  if(Math.abs(dy)>18||window.getSelection()?.toString())return;
  go(page+(Math.abs(dx)>45?(dx<0?1:-1):e.clientX<innerWidth*.22?-1:1))
 });
}
initSqlJs().then(boot).catch(err=>{$('space').textContent='The pilot could not load. '+err.message;console.error(err)})
