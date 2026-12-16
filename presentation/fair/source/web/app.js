'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const crew=[
 ['Production','Nassar','Operations lead','Explain the pilot and trace housing 0326.'],
 ['Production','Mohamed','Process engineer','Set the transfer time and run the two lanes.'],
 ['Quality & dispatch','Lyon','Quality lead','Stop loading and reveal the independent readings.'],
 ['Quality & dispatch','Gaber','Project Owner','Ask the customer to approve the pickup and negotiate the split.'],
 ['Data & planning','Adam','Database engineer','Test the blocked swap and verify the five station totals.'],
 ['Data & planning','Mahmoud','Capacity planner','Check the history and compare 500 simulated shifts per option.']
];
const zones=['The pickup','Quality alert','Dispatch','The next shift','The audit','Shift reporting','The decision'];
const names=['Gaber & Nassar  /  Customer pickup','Lyon  /  Quality lead','Gaber & Lyon  /  Dispatch control','Mohamed  /  Process engineer','Nassar & Adam  /  Production and quality','Adam & Mahmoud  /  Reporting','Mahmoud & Gaber  /  Delivery decision'];
const modules=['Module 1   ·   Pilot data','Module 2   ·   Traceability','Modules 3 + 4   ·   Ranking and integrity','Modules 3 + 6b   ·   Queue and trials','Modules 2, 3 + 4   ·   Keys, index and rollback','Modules 5 + 6a   ·   SQLite, Parquet and DuckDB','Module 6b   ·   Capacity and delivery'];
let trial=false,queued=null;let db,engine,page=0,move=15,time=0,frame=0,playing=false,compared=false,checked=false,pick='0326',details=false,planShown=false,early=false,finalized=false;
const ask=(sql,args=[])=>{const s=db.prepare(sql);try{s.bind(args);const rows=[];while(s.step())rows.push(s.getAsObject());return rows}finally{s.free()}};
const one=(sql,args)=>ask(sql,args)[0], scalar=(sql,args)=>Object.values(one(sql,args))[0];
const guard=(ok,msg)=>{if(!ok)throw new Error(msg)};
function atomic(task){
 db.run('BEGIN IMMEDIATE');
 try{task();db.run('COMMIT')}catch(e){db.run('ROLLBACK');throw e}
}
const total=()=>scalar('SELECT COUNT(*) FROM manifest');
const tag=i=>i===3?'<div class="tag">04'+(trial?'B &nbsp; / &nbsp; Timing trials':'A &nbsp; / &nbsp; Proposed change')+'</div>':'<div class="tag">0'+(i+1)+' &nbsp; / &nbsp; '+zones[i]+'</div>';
const stat=(n,label,cl='')=>'<div><div class="num '+cl+'">'+n+'</div><div class="type">'+label+'</div></div>';
const trio=(...args)=>'<div class="stats">'+args.join('')+'</div>';
const btn=(id,label,style='secondary')=>'<button id="'+id+'" class="'+style+'">'+label+'</button>';
const on=(id,fn)=>{$(id).onclick=fn};
const table=(heads,rows,marked=-1,cl='')=>'<table class="'+cl+'"><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===marked?'mark':'')+'">'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const row=(a,b)=>'<div class="row spread rule"><span>'+a+'</span><b>'+b+'</b></div>';
const mark=n=>'<span class="flag">RW / '+n+'</span>';
const stub=word=>'<div class="stub"><span class="barcode"></span><span class="type">'+word+'</span></div>';
const content=(a,b)=>'<div class="split"><div>'+tag(page)+a+'</div><div class="ticket">'+b+'</div></div>';
// Fixture readings apply only after SQL selects the top two from the full cohort.
const simulatedReadings={'0326':165,'0329':84};
const ranked=()=>ask("SELECT * FROM recheck_priority ORDER BY priority LIMIT 2");
const ready=()=>ranked().length===2 && ranked().every(r=>r.new_fit!==null);
function priorityList(){
 const rows=ask("SELECT * FROM recheck_priority ORDER BY priority");
 const todo=rows.filter(r=>r.status==='hold');
 panel('Modules 2 + 3  /  Recheck priority','<h2>Which housing should QC check first?</h2><p>SQLite ranks all '+rows.length+' original holds by the gap to the nearer fit limit. Smaller gaps come first. The earlier inspection breaks a tie, then the ID. A small gap does not prove a defect.</p><p class="good">'+todo.length+' still on hold'+(todo.length?' &nbsp; / &nbsp; Next in line · '+todo[0].specimen_id:'')+'</p>'+
 '<details><summary style="cursor:pointer">Show the SQL</summary><pre>'+esc(scalar("SELECT sql FROM sqlite_master WHERE name='recheck_priority'")+'\n\n'+scalar("SELECT sql FROM sqlite_master WHERE name='require_next_recheck'"))+'</pre></details>'+
 table(['Rank','Housing','Fit µm','Nearest limit','Gap µm','Minute','Status'],rows.map(r=>[r.priority,r.specimen_id,r.original_fit,r.nearest_limit,r.margin_um,(r.measured_s/60).toFixed(2),r.status]),todo.length?todo[0].priority-1:-1))
}
const findCase=id=>one('SELECT * FROM release_check WHERE specimen_id=?',['pilot-'+id]);
function truck(){
 const wheel=x=>'<g transform="translate('+x+' 135)"><circle r="23" fill="#142833"/><circle r="13" fill="#f9f4e7"/><circle r="9" fill="#79888b"/><circle r="4" fill="#142833"/></g>';
 return '<svg class="truck" viewBox="0 0 476 171" role="img" aria-label="RheinWerk truck waiting at the loading dock"><path d="M5 159H472" stroke="#142833" stroke-width="2"/><path d="M25 111H358V29H408L448 91V129H21Z" fill="#142833"/><path fill="#ff763c" d="M350 23H404L448 88V118H421L404 104H350Z"/><path fill="#152934" d="M366 35H400L427 77H366Z"/><path d="M439 93H453V105H439Z" fill="#f9f4e7"/><rect x="17" y="12" width="326" height="94" fill="#172f40"/><path d="M17 104H343" stroke="#ff763c" stroke-width="5"/><path fill="#ff763c" d="M55 76L74 38H86L67 76ZM73 76L92 38H104L85 76ZM91 76L110 38H122L103 76Z"/><text x="137" y="72" font-size="44" font-family="barlow-condensed" font-weight="700" fill="#f9f4e7">RHEINWERK</text><path d="M6 17H12M6 35H12M6 53H12M6 71H12M6 89H12" stroke="#63737a" stroke-width="5"/>'+[67,119,304,401].map(wheel).join('')+'</svg>'
}
const waitSQL='SELECT station,COUNT(*) AS waiting FROM operation WHERE station=? AND started_s IS NULL GROUP BY station';
const roll=()=>ask(bundle.report, {':shift':'pilot-01'});
const blocked=id=>{
 let stopped=false;
 db.run('SAVEPOINT attempt');
 try{db.run('INSERT INTO manifest VALUES (?)',[id])}
 catch(e){if(!String(e.message).includes('Quality gate blocked'))throw e;stopped=true}
 finally{db.run('ROLLBACK TO attempt; RELEASE attempt')}
 guard(stopped,'Unexpected release. Reset the exercise.');
 return stopped
};
function log(message){db.run('INSERT INTO audit(event) VALUES (?)',[message])}
function reset(){
 stop(); if(db)db.close();
 db=new engine.Database();db.exec(bundle.sql);db.exec('PRAGMA foreign_keys=ON;CREATE TABLE audit(seq INTEGER PRIMARY KEY,event TEXT NOT NULL);');
 guard(!ask('PRAGMA foreign_key_check').length,'Invalid input');
 guard(scalar('select count(*) from release_check where status=\'eligible\'')===293,'Wrong shift');
 page=0;trial=false;queued=null;move=15;allTransfers=true;time=0;compared=checked=details=planShown=early=finalized=false;pick='0326';
 log('Shift opened with 600 releases and 293 packed passes.'); render()
}
function hold(){
 if(!scalar('select count(*) from incident'))atomic(()=>{
   db.run('INSERT INTO incident VALUES (?,?,?,?)',['pilot-01',23400,27000,'End-of-shift reference failed']);
   db.run("INSERT INTO manifest SELECT specimen_id FROM release_check WHERE status='eligible'");
   guard(total()===249,'Check original manifest');
   guard(ranked().every(r=>r.specimen_id.slice(-4) in simulatedReadings),'Recheck fixtures must match the new pilot');
   log('Quality alert. 52 inspections in scope. 44 packed parts held. 249 eligible.')
 });
}
function inspect(id){
 const code='pilot-'+id;
 const next=ranked().find(r=>r.new_fit===null);
 if(!next||next.specimen_id!==code)return;
 if(!queued){
  blocked(code);queued=id;log('Priority '+next.priority+' / '+code+' blocked until recheck. Original gap '+next.margin_um+' µm.');render();return
 }
 if(queued!==id)return;
 queued=null;
 const r=findCase(id),fit=simulatedReadings[id],pass=fit>=r.lower_limit&&fit<=r.upper_limit;
 atomic(()=>{
   log(code+' independent recheck requested. Original fit '+r.original_fit+' µm.');
   db.run('INSERT INTO recheck VALUES (?,?,?,?,?)',[code,'QC-02',fit,'Lyon · simulated QC',pass?'approve':'hold']);
   if(pass)db.run('INSERT INTO manifest VALUES (?)',[code]);
   else blocked(code);
   log(code+' recheck '+fit+' µm. '+(pass?'QC approved. Added to pickup.':'Fail. Second scan blocked.'));
   guard(total()<=250,'Manifest exceeded pickup')
 });
 pick=id;render()
}

function startPanel(){
 const packed=scalar("SELECT count(*) FROM release_check WHERE phase='pilot' AND packed=1 AND original_quality='pass'");
 return content('<h1 class="hero">The <em>250th</em><br>housing</h1><p class="lede">Your truck is here for the first pickup of a new aluminium housing.</p>'+
 '<div class="opening"><span class="num good">'+packed+'</span><span class="type">Housings packed</span></div>',
 '<div class="row spread"><span class="type">First pickup</span>'+mark('Dispatch')+'</div>'+truck()+'<div class="row spread rule"><div><div class="num">250</div><div class="type">Housings due now</div></div><div class="stamp">Awaiting<br>signature</div></div>'+stub('Would you sign?'))
}


function incident(){
 const q=one("SELECT COUNT(*) n, SUM(packed) packed, SUM(original_quality='fail') reject FROM release_check WHERE exposed=1");
 const first=scalar("SELECT COUNT(*) FROM release_check WHERE phase='pilot' AND original_quality='pass' AND packed=1");
 return content('<h1>One housing short</h1><p class="lede">The fit gauge failed its final check. We held the packed housings it measured in the last hour.</p>'+
 '<div class="math">'+stat(first,'Packed')+'<span>−</span>'+stat(q.packed,'Held')+'<span>=</span>'+stat(first-q.packed,'Initially clear','good')+'</div><div class="controls">'+btn('seeHold','View inspection list','secondary small')+btn('rank','View all 44 ranks','secondary small')+'</div>',
 '<div class="row spread"><span class="type">QC-01 &nbsp; / &nbsp; Fit gauge</span><span class="stamp red">Hold</span></div><h2>'+q.n+' inspections in one hour</h2>'+row('Last good check','Minute 390')+row('Failed check','Minute 450')+row('Already rejected',q.reject)+row('Still packing',q.n-q.reject-q.packed)+row('Packed and under review',q.packed)+stub('Before rechecks'))
}

function scans(){
 const samples=ranked(), done=samples.filter(r=>r.new_fit!==null).length;
 const first=samples[0], second=samples[1], next=samples[done];
 const [a,b]=samples.map(r=>r.specimen_id.slice(-4));
 const pending=scalar("SELECT count(*) FROM recheck_priority WHERE status='hold'");
 const tie=one("SELECT * FROM recheck_priority WHERE margin_um=? AND priority>? ORDER BY priority LIMIT 1",[second.margin_um,second.priority]);
 const why=tie?b+' and '+tie.specimen_id.slice(-4)+' had the same '+second.margin_um+' µm gap. '+(second.measured_s<tie.measured_s?'QC inspected '+b+' earlier, so it ranks second.':'The earlier ID takes priority when inspection times match.'):'Earlier inspection time breaks a tie, then the housing ID.';
 const cards=samples.map(r=>{
   const id=r.specimen_id.slice(-4),tested=r.new_fit!==null,active=r===next;
   const action=tested?(r.status==='eligible'?'Approved':'Blocked'):active?(queued?'Recheck →':'Scan →'):'Next in line';
   const gap=tested?'Original gap '+r.margin_um+' µm':r.margin_um+' µm '+(r.nearest_limit===r.lower_limit?'above ':'below ')+r.nearest_limit;
   return '<button class="qcRow '+(active?'active':tested?'resolved':'later')+'" id="p'+id+'" '+(active?'':'disabled')+'>'+
    '<span class="rankNo">#'+r.priority+'</span><span class="qcID">'+id+'</span>'+
    '<span class="qcData"><b>'+r.original_fit+' µm'+(tested?' → '+r.new_fit+' µm':'')+'</b><small>'+gap+'</small></span>'+
    '<span class="qcAct '+(tested?(r.status==='eligible'?'green':'red'):'')+'">'+action+'</span></button>'
 }).join('');
 const title=queued?'Scan blocked':done===0?'Which two do we <em>recheck first?</em>':done===1?'Why check <em>'+b+'</em> next?':'We have <em>'+total()+'</em> cleared housings';
 const msg=queued?'<b>'+queued+'</b> is on hold. SQLite blocked its old pass label. QC needs a new measurement from the independent gauge.':
    done===0?'SQLite ranks all 44 held housings by how close their original readings were to either fit limit. The smallest gap goes first.':
    done===1?'<b>'+a+'</b> earned the last spot. QC still needs to check the second-ranked housing before clearing it for any shipment.':
    '<b>'+a+'</b> passed the independent check. <b>'+b+'</b> exceeded the upper limit and stayed off the truck.';
 return content('<h1>'+title+'</h1><p class="lede">'+msg+'</p>'+
    trio(stat(total()+'<span style="font-size:.5em"> / 250</span>','Pickup list','good'),stat(pending,'Still on hold'))+
    '<div class="controls">'+btn('rank','View all 44 ranks','secondary small')+btn('log','Scan history','secondary small')+(done===2?btn('list','250 IDs ↓','secondary small'):'')+'</div>',
    '<div class="row spread"><span class="type">Recheck priority</span>'+mark('QC-02')+'</div><h2>Fit limits &nbsp; '+first.lower_limit+'–'+first.upper_limit+' µm</h2>'+cards+
    '<p class="note">'+(done===2?'We ranked all 44 by the smallest gap to either fit limit. ':'')+why+'</p>'+stub('Simulated rechecks · '+done+' / 2'))
}

const fullShift=27000, replayMs=4000;
let allTransfers=true,ticks=[];
const options=()=>allTransfers?[0,5,10,15]:[0,move];
const prepSQL=`WITH cycles AS (
  SELECT p.released_s,
         o.finished_s - o.started_s AS prep_s
  FROM part AS p JOIN operation AS o USING (part_id)
  WHERE p.shift_id = 'pilot-01' AND o.station = 'preparation'
    AND o.finished_s IS NOT NULL
)
SELECT COUNT(*) AS n,
       (MAX(released_s) - MIN(released_s)) * 1.0 /
         (COUNT(*) - 1) AS interval_s,
       AVG(prep_s) AS prep, MAX(prep_s) AS longest
FROM cycles`;
function proposal(){
 const a=one(prepSQL),gap=a.interval_s,prep=Math.round(a.prep);
 const waiting=roll().find(r=>r.station==='machining').waiting;
 return '<div class="proposal"><div class="proposalMain">'+tag(page)+
 '<h1>Prepare <em>B</em> while A runs</h1>'+
 '<p class="lede">'+waiting+' housings waited for machining. The preparation operator could check B’s job ticket and stage B while the machine works on A.</p>'+
 '<div id="floor"></div><div class="row spread caption"><p class="good" id="actionLine"></p>'+btn('showAgain','Replay ↻','secondary small')+'</div>'+
 '<div class="controls">'+btn('queues','See the queue','secondary small')+btn('method','How we chose the times','secondary small')+'</div></div>'+
 '<div class="ticket"><div class="row spread"><span class="type">Pilot data</span>'+mark(a.n+' housings')+'</div>'+
 '<h2>How much time is free?</h2>'+
 '<div class="row spread interval"><span>Time between releases</span><b>'+gap+' s</b></div>'+
 '<div class="timeBar"><div style="width:'+100*prep/gap+'%">'+prep+' s prep</div><div>'+(gap-prep)+' s free</div></div>'+
 '<p>SQLite showed about <b>'+(gap-prep)+' seconds</b> of spare time per blank on average.</p>'+
 '<h3>Why 5, 10 and 15 seconds?</h3><p>We tested five-second steps against the original process. The next step, 20 seconds, would exceed the average gap.</p>'+
 '<p class="caveat">We still need to time the two tasks on the line.</p></div></div>'
}
function method(){
 const a=one(prepSQL),gap=a.interval_s,free=gap-a.prep;
 const rows=[0,5,10,15].map(m=>[m+' s',(a.prep+m).toFixed(2)+' s',(70-m)+' s',(free-m).toFixed(2)+' s']);
 panel('04  /  Trial design','<h2>Why these three times?</h2>'+
 '<p>SQLite averaged '+a.n+' completed preparation visits in our simulated pilot. A blank arrived every '+gap+' seconds. Preparation took '+a.prep.toFixed(2)+' seconds on average, leaving <b class="good">'+free.toFixed(2)+' seconds</b> per new blank.</p>'+
 '<details id="timeQuery"><summary>Show the SQLite calculation</summary><pre>'+esc(prepSQL)+'</pre></details>'+
 '<p>We chose five-second steps to compare small, medium and large changes. A fourth step of 20 seconds would exceed the average gap. The pilot only records whole station times.</p>'+
 table(['Setup moved','Mean prep','Model machining¹','Mean time left'],rows)+
 '<p class="muted">¹ The Python model uses 62–78 seconds for machining before stops, averaging 70. Each second moved adds one second to preparation and frees one at machining. Blanks already in the queue only need the extra task.</p>'+
 '<p>Time both tasks on the line. The longest preparation took '+a.longest+' seconds. Adding 15 would take '+(a.longest+15)+' seconds, so some blanks could queue at preparation.</p>')
}
function attachProposal(){
 on('queues',queuePanel);on('method',method);mountFactory(0)
}

function race(){
 const line=roll().find(r=>r.station==='machining');
 const lane=(m,j)=>'<div id="lane'+j+'" class="lane"><div><strong>'+(m?m+' s moved':'Current process')+'</strong><span class="type">'+(70-m)+' s avg. machining</span></div><div class="track"><i id="bar'+j+'"></i></div><div id="val'+j+'" class="num">0</div></div>';
 return '<div class="raceView">'+tag(page)+'<div class="row spread"><h1>Can we deliver the other 350?</h1>'+btn('queues',line.waiting+' waiting at machining ↗','secondary small')+'</div>'+
 '<p class="lede">Each second we move adds one second to preparation and frees one second at machining.</p>'+
 '<div class="controls switches"><span class="type">Setup moved</span>'+[0,5,10,15].map(m=>btn('opt'+m,m?m+' s':'All three','control'+((allTransfers?m===0:m===move)?' on':''))).join('')+'<span class="grow"></span>'+btn('method','Why these times?','secondary small')+btn('setup','What moves?','secondary small')+'</div>'+
 '<div class="lanes '+(allTransfers?'together':'pair')+'"><div class="target"><span class="type">350 goal</span></div>'+options().map(lane).join('')+'</div>'+
 '<div class="controls scrubRow">'+btn('play','Run all ▶','primary')+'<input type="range" min="0" max="27000" step="1" value="'+time+'" id="scrub" aria-label="Elapsed shift seconds"><span id="clock"></span>'+btn('end','End of shift','secondary small')+'</div>'+
 '<p id="raceNote" class="good"></p><div class="type muted">Simulated second shift · 50 minutes for QC · Same tests and downtime</div></div>'
}
function paint(){
 const n=ticks.map((lane,i)=>{
   let lo=0,hi=lane.length;
   while(lo<hi){const j=(lo+hi)>>1;if(lane[j]<=time)lo=j+1;else hi=j}
   $('val'+i).textContent=lo;
   $('bar'+i).style.transform='scaleX('+(lo/420)+')';
   $('lane'+i).classList.toggle('reached',lo>=350);
   return lo
 });
 const end=time===fullShift;
 $('next').textContent=end?'Under the hood →':'See shift result →';
 $('scrub').value=time;$('clock').textContent=Math.floor(time/60)+' / 450 min';
 $('play').textContent=playing?'Pause Ⅱ':end?'Replay ↻':time?'Resume ▶':allTransfers?'Run all ▶':'Run shift ▶';
 const finish=ticks.at(-1)[349];
 const stamp=finish?Math.floor(finish/60)+' min '+finish%60+' s':'';
 let line='Each bar counts accepted housings packed on the same line.';
 if(end&&allTransfers)line='10 s and 15 s both reached 350. The 15 s trial got there first, after '+stamp+'.';
 else if(n.at(-1)>=350)line=(allTransfers?'15 s trial':'Trial')+' reached 350 after '+stamp+'.'+(end?' Finished '+(n.at(-1)-350)+' above target.':'');
 else if(end)line='Still '+(350-n.at(-1))+' short. Try moving more setup time.';
 else if(time>0&&time<=3000)line='QC is reviewing held parts for the first 50 minutes.';
 $('raceNote').textContent=line;
}
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;playing=false}
function play(){
 if(playing){stop();paint();return}
 if(time===fullShift)time=0;
 const from=time,start=performance.now();playing=true;paint();
 function tick(now){
   time=Math.max(from,Math.min(fullShift,Math.floor(from+(now-start)*fullShift/replayMs)));
   if(time<fullShift)frame=requestAnimationFrame(tick);else stop();
   paint()
 }
 frame=requestAnimationFrame(tick)
}
function attachRace(){
 ticks=options().map(n=>ask('SELECT packed_s FROM finishes WHERE seconds=? ORDER BY packed_s',[n]).map(r=>r.packed_s));
 for(const m of [0,5,10,15]){
   const opt=$('opt'+m);opt.setAttribute('aria-pressed',String(opt.classList.contains('on')));
   opt.onclick=()=>{
     stop();allTransfers=m===0;move=m||15;time=0;
     document.querySelector('.raceView').outerHTML=race();attachRace();$('opt'+m).focus({preventScroll:true});play()
   }
 }
 on('play',play);on('end',()=>{stop();time=fullShift;paint()});
 $('scrub').oninput=e=>{stop();time=Number(e.target.value);paint()};
 on('queues',queuePanel);on('method',method);on('setup',setup);paint()
}

function indexTest(){
 const plan='EXPLAIN QUERY PLAN '+waitSQL;
 db.run('DROP INDEX IF EXISTS queue_lookup');
 const old=ask(plan,['machining']).map(r=>r.detail),before=ask(waitSQL,['machining']);
 db.run('CREATE INDEX queue_lookup ON operation(station,started_s)');
 const after=ask(waitSQL,['machining']),now=ask(plan,['machining']).map(r=>r.detail);
 guard(JSON.stringify(before)===JSON.stringify(after),'Results changed after indexing');
 return {old,now,value:after[0].waiting};
}
function rollbackTest(){
 const prior=JSON.stringify(ask('SELECT specimen_id FROM manifest ORDER BY specimen_id'));
 const n=total();
 db.run('BEGIN');
 try{
  db.run("DELETE FROM manifest WHERE specimen_id='pilot-0329'");
  guard(total()===n-1,'No manifest change');
  db.run("INSERT INTO manifest VALUES('pilot-0326')");
  throw Error('Expected to block')
 }catch(e){if(!String(e.message).includes('Quality gate blocked'))throw e}
 finally{db.run('ROLLBACK')}
 guard(JSON.stringify(ask('SELECT specimen_id FROM manifest ORDER BY specimen_id'))===prior&&total()===n&&scalar("SELECT count(*) FROM manifest WHERE specimen_id='pilot-0329'")===1,'Rollback failed');
 log('A bad swap was rolled back. All 250 original IDs remain.');
}

function audit(){
 const r=findCase('0326');
 const t=one("SELECT started_s-arrived_s wait_s,finished_s-started_s cycle_s FROM operation WHERE station='machining' AND part_id=?",[r.part_id]);
 return content('<h1>What happened to <em>0326?</em></h1><p class="lede">It waited '+Math.floor(t.wait_s/60)+' minutes and '+t.wait_s%60+' seconds for '+t.cycle_s+' seconds of machining. Then it failed the second fit check.</p><div class="controls">'+btn('lookup','Trace a housing')+btn('rollback','Try a bad swap','primary')+'</div><div class="controls">'+btn('plan','Check the index','secondary small')+btn('challenge','Challenge gauge record','secondary small')+'</div><p class="note">'+(details?'SQLite blocked the insert. The app restored all 250 original IDs.':'Can someone replace approved housing 0329 with 0326?')+'</p>',
 '<div class="row spread"><span class="type">Inspection record</span>'+mark(r.specimen_id)+'</div><h2>One ID, two readings</h2>'+row('Original fit',r.original_fit+' µm')+row('Independent fit','<span class="red">'+r.new_fit+' µm</span>')+row('Upper limit',r.upper_limit+' µm')+row('Pickup list','<span class="red">BLOCKED</span>')+stub('Original retained'))
}

function compare(){
 const live=roll(),copy=ask('SELECT * FROM station_report ORDER BY station');
 guard(JSON.stringify(live)===JSON.stringify(copy),'Station summary differs from original');
 const history=ask(bundle.rollup).map(r=>Object.values(r));
 guard(JSON.stringify(history)===JSON.stringify(bundle.history),'History differs from DuckDB');
 compared=true;log('All five live station totals match. All five historical groups match the DuckDB run.');render();
}
function reports(){
 const bounds=one("SELECT min(waiting) lo,max(waiting) hi,count(*) n FROM history WHERE station='machining'");
 const data=ask('SELECT * FROM station_report ORDER BY CASE station WHEN \'preparation\' THEN 1 WHEN \'machining\' THEN 2 WHEN \'assembly\' THEN 3 WHEN \'inspection\' THEN 4 ELSE 5 END');
 return content('<h1>Can we trust five rows?</h1><p class="lede">SQLite records every station visit. The supervisor sees one row per station.</p>'+trio(stat(scalar('select count(*) from operation').toLocaleString('en-US'),'Visits'),stat(data.length,'Rows','good'))+'<div class="controls">'+btn('compare',compared?'Run checks again':'Verify the report','primary')+btn('history','History evidence')+'</div><p class="note">'+(compared?'SQLite and the saved DuckDB totals agree. All '+bounds.n+' simulated shifts on the original line ended with '+bounds.lo+' to '+bounds.hi+' waiting at machining.':'Check the five rows, then compare 120 simulated shifts on the original line.')+'</p>',
 '<div class="row spread"><span class="type">Shift summary</span>'+mark('pilot-01')+'</div><h2>At the end of shift one</h2>'+table(['Station','Done','Waiting','Active'],data.map(r=>[r.station,r.finished,r.waiting,r.active]),1)+stub(compared?'Both checks passed':'Awaiting check'))
}
function trials(){
 return ask('SELECT seconds, SUM(packed>=350) AS hits, COUNT(*) AS trials, MAX(CASE WHEN seed=42 THEN packed END) AS example FROM moves GROUP BY seconds ORDER BY seconds')
}
function validateIDs(){
 guard(total()===250,'Review first pickup');
 guard(scalar("SELECT COUNT(*) FROM manifest JOIN release_check USING(specimen_id) WHERE status<>'eligible'")===0,'Manifest contains hold');
 guard(scalar("SELECT COUNT(*) FROM proposed WHERE packed_s<=27000 AND width_um BETWEEN 49900 AND 50100 AND fit_um BETWEEN 80 AND 160")===350,'Second pickup quality');
 guard(scalar('SELECT COUNT(*) FROM proposed JOIN release_check USING(part_id) WHERE exposed=1')===0,'Incident overlap');
 guard(scalar('SELECT COUNT(*) FROM (SELECT part_id FROM manifest JOIN release_check USING(specimen_id) UNION SELECT part_id FROM proposed)')===600,'Duplicate IDs');
 guard(scalar('SELECT COUNT(*) FROM (SELECT part_id FROM proposed EXCEPT SELECT part_id FROM finishes WHERE seconds=15 AND packed_s<=23852)')===0,'Mismatch with simulated results');
}
function verifyPlan(){
 validateIDs();
 log('600 distinct proposed IDs in two pickups. No earlier suspect IDs in the second pickup.');
 finalized=true;render()
}
function decision(){
 return content('<h1>'+(finalized?'Two pickups<br><em>600 distinct IDs</em>':'Would you approve a second shift?')+'</h1><p class="lede">'+(finalized?'250 are eligible now. We project 350 next shift if the setup trial succeeds. Would you accept a split delivery?':'Ten seconds worked in this example but fell short in 80 of 500 runs. Fifteen reached the target in all 500. We still need to time the setup work.')+'</p>'+
 (finalized?'<div class="shipSplit"><span>250 cleared</span><span>350 projected</span></div>':'')+
 '<div class="controls">'+(finalized?btn('downloadPlan','Export proposed IDs ↓')+btn('finalLog','Audit trail'):btn('verify','Check both pickup lists','primary')+btn('revise','Review trials'))+'</div><p class="note">We missed the original target of 600 in one shift.</p>',
 '<div class="row spread"><span class="type">Second shift &nbsp; / &nbsp; 350 due</span>'+mark('M6b')+'</div><h2>500 runs per option</h2>'+table(['Moved','Seed 42','Reached 350'],trials().map(r=>[r.seconds+' s',r.example,r.hits+' / '+r.trials]),3)+'<p class="note">Assumes a verified gauge, one more staffed shift and up to 250 extra blanks. No held stock counts toward the 350.</p>'+stub(finalized?'Plan checked':'Proposal only'))
}
function forward(){
 if(page===0)hold();
 if(page===2&&!ready()){inspect(queued||ranked().find(r=>r.new_fit===null).specimen_id.slice(-4));return}
 if(page===5&&!compared){compare();return}
 if(page===3&&!trial){trial=true;render();return}
 if(page===3&&time<fullShift){$('end').click();return}
 if(page===6&&!finalized){verifyPlan();return}
 if(page===6){challenges();return}
 page++;render()
}
let lastScene=-1;
function render(){
 stop();
 const key=page===3&&trial?'4b':page;
 const entering=lastScene!==key;
 lastScene=key;
 const view=[startPanel,incident,scans,trial?race:proposal,audit,reports,decision];
 $('space').innerHTML='<div class="scene">'+view[page]()+'</div>';
 const stage=$('space').firstElementChild;
 if(entering)stage.classList.add('entering');
 else if(page===2&&queued)stage.classList.add('scanning');
 else if(page===2){
  stage.classList.add('result');
  if($('p'+pick))$('p'+pick).classList.add('justChecked');
 }
 if((page===5&&compared)||(page===6&&finalized))stage.classList.add('verified');
 $('operator').textContent=names[page];$('module').textContent=modules[page];
 $('prev').disabled=page===0;
 $('next').textContent=['Quality update →','Check in priority order →','Plan the balance →','Under the hood →','Verify the totals →','Make the call →','Q&A trials ↗'][page];
 $('next').disabled=false;
 if(page===2&&!ready())$('next').textContent=queued?'Recheck '+queued+' →':'Scan '+ranked().find(r=>r.new_fit===null).specimen_id.slice(-4)+' →';
 if(page===5&&!compared)$('next').textContent='Check totals →';
 if(page===3&&!trial)$('next').textContent='Compare the times →';
 if(page===6&&!finalized)$('next').textContent='Verify both lists →';
 if(page===1)on('seeHold',showHold); if(page===1||page===2)on('rank',priorityList);
 if(page===2){
  for(const r of ranked()){const k=r.specimen_id.slice(-4);on('p'+k,()=>inspect(k))}
  on('log',auditLog);if($('list'))on('list',()=>download(false));
 }
 if(page===3){if(trial)attachRace();else attachProposal()}
 if(page===4){on('challenge',gauge);on('lookup',lookup);on('plan',()=>proof(2));on('rollback',()=>{rollbackTest();details=true;render();swapReplay()})}
 if(page===5){on('compare',compare);on('history',()=>proof(5))}
 if(page===6){
  if(finalized){on('downloadPlan',()=>download(true));on('finalLog',auditLog)}
  else{on('verify',verifyPlan);on('revise',()=>{trial=true;page=3;render()})}
 }
 window.scrollTo(0,0)
}
function download(both){
 guard(total()===250 && !scalar("SELECT count(*) FROM manifest LEFT JOIN release_check USING(specimen_id) WHERE status IS NOT 'eligible'"),'Check each ID before export');
 if(both){guard(finalized,'Verify both lists first');validateIDs()}
 const a=ask('SELECT part_id FROM manifest JOIN release_check USING(specimen_id) ORDER BY part_id').map(r=>'1,'+r.part_id+',approved in demo');
 if(both&&finalized)a.push(...ask('SELECT part_id FROM proposed ORDER BY part_id').map(r=>'2,'+r.part_id+',simulation only'));
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([['pickup,part_id,status',...a].join('\r\n')],{type:'text/csv'}));
 link.download=both?'proposed-600.csv':'pickup-250.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function panel(title,body){
 if(playing){stop();paint()}
 $('label').textContent=title;$('panel').innerHTML=body;
 if(!$('drawer').open)$('drawer').showModal();$('drawer').scrollTop=0
}
function showHold(){
 const rows=ask("SELECT specimen_id,measured_s,original_fit,status FROM release_check WHERE exposed=1 ORDER BY measured_s");
 panel('Module 2  /  Traceability','<h2>52 inspections in the last hour</h2><p>One simulated fit gauge. The last good reference was at minute 390. Inspection time determines exposure. Packing time tells us which units might leave.</p>'+table(['ID','Minute','Fit, µm','Status'],rows.map(r=>[r.specimen_id,(r.measured_s/60).toFixed(2),r.original_fit,r.status])))
}
function auditLog(){
 panel('Module 4  /  Session record','<h2>Dispatch log</h2>'+table(['Event','Decision'],ask('SELECT * FROM audit ORDER BY seq DESC').map(r=>[r.seq,r.event]),-1,'crew')+'<p>Session only. Reset clears this log.</p>')
}
function queuePanel(){
 panel('Module 3  /  Station comparison','<h2>Where did the 600 housings go?</h2>'+table(['Station','Finished','Waiting','Active','Mean wait'],roll().map(r=>[r.station,r.finished,r.waiting,r.active,(r.wait_s/r.arrivals/60).toFixed(2)+' min']),2)+'<p>293 packed + 79 rejected + 228 unfinished = 600. Of the unfinished housings, 226 were waiting at machining, one was being machined and one was being packed. A new part arrives every 45 seconds. Machining occupies 62–78 seconds per part before stops. Waiting time includes the time queued through the cutoff.</p><p>Each second of setup moved off machining adds one second to preparation. The task times are a hypothesis.</p>')
}
function lookup(){
 panel('Modules 2 + 3  /  Parameterized lookup','<h2>Trace a housing</h2><div class="controls"><input id="spec" aria-label="Specimen ID" maxlength="24" value="pilot-0326">'+btn('search','Look up','primary')+['proto-02','pilot-0001','pilot-0600','pilot-0329'].map(s=>btn(s,s,'secondary small')).join('')+'</div><div id="trace"></div>');
 const run=()=>{
 let id=$('spec').value.trim();const r=one('SELECT * FROM release_check WHERE specimen_id=?',[id]);
 if(!r){$('trace').textContent='No record for this ID.';return}
 $('trace').innerHTML='<h3>'+esc(r.specimen_id)+' / '+esc(r.status)+'</h3>'+table(['Test','Min','Max','Original µm','Result'],ask('SELECT * FROM test_outcome WHERE specimen_id=? ORDER BY test_code',[id]).map(t=>[t.test_code,t.lower_limit,t.upper_limit,t.value??'—',t.outcome]))+(r.new_fit?'<p>Separate recheck = '+r.new_fit+' µm</p>':'')+(r.part_id?table(['Station','Arrival, s','Start, s','End, s'],ask('SELECT * FROM operation WHERE part_id=? ORDER BY arrived_s',[r.part_id]).map(o=>[o.station,o.arrived_s,o.started_s??'—',o.finished_s??'—'])):'<p>Prototype excluded from production.</p>')};
 on('search',run);$('spec').onkeydown=e=>{if(e.key==='Enter')run()};
 for(const s of ['proto-02','pilot-0001','pilot-0600','pilot-0329'])on(s,()=>{$('spec').value=s;run()});run()
}
function proof(i){
 const t=bundle.timing;
 const tabs=['1','2','3','4','5','6a','6b'];
 const code=str=>'<pre>'+esc(str)+'</pre>';
 const schema=(type,name)=>scalar("SELECT sql FROM sqlite_master WHERE type=? AND name=?",[type,name]);
 let text='';
 if(i===0)text='<h2>One shift, eight input files</h2><p>Python generated a repeatable pilot with seed 42. The loader checked the second import against the stored rows. The live browser starts with a fresh copy of the validated records.</p>'+table(['Table','Rows'],['shift','part','operation','downtime','product_revision','specimen','test_spec','test_measurement'].map(n=>[n,scalar('SELECT COUNT(*) FROM '+n)]))+'<p>293 packed passes + 79 rejects + 228 unfinished = 600 releases. Three prototypes are excluded.</p>';
 if(i===1)text='<h2>What connects a measurement to a part?</h2><p>A specimen ID links each test to a housing. The revision selects the limits. A left join keeps missing measurements pending. The simulated incident assumes one fit gauge because the original pilot has no gauge IDs.</p>'+btn('specBrowse','Trace a specimen','primary')+'<img alt="Pilot database entity relationship diagram" src="data:image/png;base64,'+bundle.erd+'"><p>The diagram shows the original production and quality schema. The fair adds incident, recheck, manifest and audit records.</p>'+code(schema('view','test_outcome'));
 if(i===2){const p=indexTest();text='<h2>Same '+p.value+' waiting parts, two lookup plans</h2><p>The station name is bound as a parameter. SQLite can search by station and missing start time using a two-column index. This checks the result and plan. Query performance and physical cycle time are separate.</p>'+code(waitSQL+'\n\nBefore  '+p.old.join(' / ')+'\nAfter   '+p.now.join(' / '))+btn('specBrowse','Try an ID')+code(schema('view','recheck_priority'))+'<p>The shift summary also measures wait through the cutoff for housings still queued.</p>'+code(bundle.report)}
 if(i===3)text='<h2>Which rule stopped the scan?</h2><p>An exposed unit needs an independent in-range result and approval. The original measurements remain in the database. A failed manifest insert raises an error. The swap exercise explicitly rolls the transaction back.</p>'+code(schema('trigger','release_gate'))+btn('showAudit','View audit log')+code(schema('view','release_check'));
 if(i===4)text='<h2>Five rows that can be rebuilt</h2><p>Keep the original station visits and tests separate. Group visits by station and count each downtime event once. A report copy is convenient but must be refreshed when the input changes.</p>'+table(['Station','Visits','Finished','Waiting','Active'],roll().map(r=>[r.station,r.arrivals,r.finished,r.waiting,r.active]))+code(schema('table','station_report'));
 if(i===5)text='<h2>SQLite and DuckDB agree on 120 shifts</h2><p>The browser groups 600 station rows with SQLite. The Python build independently read Parquet using DuckDB '+esc(bundle.version)+'. Compare the five groups against the saved results.</p>'+table(['Station','SQLite finished','DuckDB finished','SQLite waiting','DuckDB waiting'],ask(bundle.rollup).map((r,j)=>[r.station,r.finished,bundle.history[j][2],r.waiting,bundle.history[j][3]]))+'<h3>Team benchmark • 21 timed rounds</h3>'+table(['Storage and reader','Bytes','Median read'],[['SQLite copy',Number(t.sqlite_bytes).toLocaleString('en-US'),Number(t.sqlite_median_ms).toFixed(3)+' ms'],['Parquet / DuckDB',Number(t.parquet_bytes).toLocaleString('en-US'),Number(t.duckdb_median_ms).toFixed(3)+' ms']])+'<p>The separate export took '+Number(t.export_ms).toFixed(1)+' ms on the team benchmark computer. Keep SQLite for dispatch and use Parquet for a compact handoff. Timings are specific to this workload.</p>'+code(bundle.rollup);
 if(i===6)text='<h2>What must be true before we promise 350?</h2><p>Confirm the customer accepts split delivery. Observe a real cycle and time work that can move to preparation. Test with the same quality limits and an independently verified gauge.</p>'+table(['Shift 2 option','Lowest','Highest','Hit 350'],ask('SELECT seconds, MIN(packed) lo, MAX(packed) hi, SUM(packed>=350) wins FROM moves GROUP BY seconds').map(r=>[r.seconds+' s moved',r.lo,r.hi,r.wins+' / 500']))+'<p>500 future seeds start from the same handoff. Two scheduled stops total 14 minutes. The model reserves 50 inspection minutes for reviews, allows up to 250 new blanks and excludes all earlier suspect parts from pickup two. Unlimited intermediate buffers and no extra interruptions are assumed.</p><p>At 15 seconds moved, the example gives 188 housings from existing work and 162 from new blanks for pickup two. The 350th finishes at 397 min 32 s. The full shift could finish 396. The original one-shift promise remains unproven.</p>'+code('SELECT seconds, SUM(packed >= 350), COUNT(*)\nFROM moves GROUP BY seconds ORDER BY seconds');
 panel('Evidence desk  /  SQLite running locally','<div class="controls">'+tabs.map((t,j)=>btn('tab'+j,'Module '+t,'tab '+(i===j?'on':''))).join('')+'</div>'+text);
 tabs.forEach((v,j)=>on('tab'+j,()=>proof(j)));if($('specBrowse'))on('specBrowse',lookup);if($('showAudit'))on('showAudit',auditLog)
}
function team(){
 panel('RheinWerk  /  Shift crew','<h2>Who can stop the truck?</h2><p><strong>Gaber, Project Owner</strong>, makes the customer commitment. <strong>Nassar, Operations Lead</strong>, runs the demonstration. Lyon can stop the pickup.</p>'+table(['Team','Name','Role','Action'],crew,-1,'crew')+'<p class="muted">The customer has the last word on a split delivery.</p>')
}
const review={"release":[{"released":"600","deferred":"0","waiting":"226","packed":"293","held":"44","clear":"249"},{"released":"450","deferred":"150","waiting":"76","packed":"293","held":"44","clear":"249"},{"released":"400","deferred":"200","waiting":"26","packed":"293","held":"44","clear":"249"},{"released":"375","deferred":"225","waiting":"1","packed":"293","held":"44","clear":"249"},{"released":"350","deferred":"250","waiting":"0","packed":"274","held":"25","clear":"249"},{"released":"300","deferred":"300","waiting":"0","packed":"232","held":"0","clear":"232"}],"sensitivity":[{"scenario":"standard","move":"0","hit350":"0","min":"284","mean":"305.92","max":"327","runs":"500"},{"scenario":"standard","move":"5","hit350":"2","min":"307","mean":"329.58","max":"350","runs":"500"},{"scenario":"standard","move":"10","hit350":"420","min":"333","mean":"356.83","max":"380","runs":"500"},{"scenario":"standard","move":"11","hit350":"479","min":"339","mean":"362.97","max":"386","runs":"500"},{"scenario":"standard","move":"12","hit350":"495","min":"344","mean":"369.2","max":"391","runs":"500"},{"scenario":"standard","move":"13","hit350":"500","min":"350","mean":"375.73","max":"398","runs":"500"},{"scenario":"standard","move":"14","hit350":"500","min":"356","mean":"382.41","max":"405","runs":"500"},{"scenario":"standard","move":"15","hit350":"500","min":"364","mean":"389.28","max":"411","runs":"500"},{"scenario":"plus30","move":"0","hit350":"0","min":"266","mean":"284.73","max":"305","runs":"500"},{"scenario":"plus30","move":"5","hit350":"0","min":"285","mean":"306.73","max":"327","runs":"500"},{"scenario":"plus30","move":"10","hit350":"6","min":"309","mean":"332.32","max":"354","runs":"500"},{"scenario":"plus30","move":"11","hit350":"38","min":"316","mean":"337.96","max":"360","runs":"500"},{"scenario":"plus30","move":"12","hit350":"107","min":"322","mean":"343.7","max":"367","runs":"500"},{"scenario":"plus30","move":"13","hit350":"251","min":"326","mean":"349.69","max":"372","runs":"500"},{"scenario":"plus30","move":"14","hit350":"402","min":"332","mean":"355.88","max":"379","runs":"500"},{"scenario":"plus30","move":"15","hit350":"470","min":"338","mean":"362.41","max":"385","runs":"500"},{"scenario":"only200","move":"0","hit350":"0","min":"284","mean":"305.92","max":"327","runs":"500"},{"scenario":"only200","move":"5","hit350":"2","min":"307","mean":"329.58","max":"350","runs":"500"},{"scenario":"only200","move":"10","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"},{"scenario":"only200","move":"11","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"},{"scenario":"only200","move":"12","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"},{"scenario":"only200","move":"13","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"},{"scenario":"only200","move":"14","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"},{"scenario":"only200","move":"15","hit350":"271","min":"327","mean":"350.34","max":"373","runs":"500"}],"extra":{"10":420,"13":499,"15":500},"example":{"10":325,"13":345,"15":356}};
function scenes(){
 const stops=['Would you sign for 250?','The quality hold','The two highest-priority rechecks','Prepare the next blank','The story of 0326','The shift report','The customer decision'];
 panel('The 250th Housing  /  Navigation','<h2>Seven parts</h2><p>Choose a scene to rehearse. Jumping ahead completes any required earlier checks using the simulated pilot.</p><div class="sceneList">'+stops.map((s,i)=>i===3?btn('jump3','04A &nbsp; '+s,page===3&&!trial?'primary':'secondary')+btn('jumpTrial','04B &nbsp; Timing trials',page===3&&trial?'primary':'secondary'):btn('jump'+i,'0'+(i+1)+' &nbsp; '+s,i===page?'primary':'secondary')).join('')+'</div><p>Use the arrow keys to step through the demo. Press Esc to close this panel. Reset starts a fresh shift.</p>');
 on('jumpTrial',()=>jump(3,true));
 stops.forEach((s,i)=>on('jump'+i,()=>jump(i,false)));
 function jump(i,timing){
   $('drawer').close();stop();
   if(i>0)hold();
   if(i>=3&&!ready()){
    if(queued)inspect(queued);
    for(const r of ranked())if(r.new_fit===null){let id=r.specimen_id.slice(-4);inspect(id);inspect(id)}
   }
   if(i>=6&&!compared)compare();
   trial=timing;page=i;render()
 }
}
// The illustration is a proposed sequence. The measured logs only describe station totals.
function factory(m){
 const blank=(id,letter,col,shade)=>`<g id="${id}">
 <path d="M-45 0v-31l10-9h72l8 9v31Z" fill="${shade}" stroke="#0a1c27" stroke-width="2"/>
 <path d="M-45-31l10-9h72l8 9Z" fill="${col}"/>
 <rect x="-45" y="-30" width="82" height="30" fill="${col}" stroke="#132b39" stroke-width="2" rx="3"/>
 <circle cx="-29" cy="-15" r="6" fill="#192d3a"/><circle cx="20" cy="-15" r="6" fill="#192d3a"/>
 <text x="-5" y="-7" font-size="24" font-weight="700" fill="#0b2637" text-anchor="middle">${letter}</text></g>`;
 const person=(x,y,jacket,skin,flip)=>`<g transform="translate(${x} ${y}) scale(${flip} 1)">
 <path d="M-19 9L-20 80H18L12 10" fill="#243d50"/><path d="M-3 27v45" stroke="#142b3a" stroke-width="6"/>
 <path d="M-10-49h19v22h-19z" fill="${skin}"/><path d="M-8-35L-25-26Q-33-10-27 21H18L21-14L14-31L7-34L1-27Z" fill="${jacket}"/>
 <path d="M-10-32v46m18-43v43M-25 3h43" fill="none" stroke="#fff1cd" stroke-width="5"/>
 <path d="M-16-67q0-22 21-19 17 1 17 21l4 9-5 1q-1 18-14 14l-13-6-9-6Z" fill="${skin}"/>
 <path d="M-18-70h26v8l-10 5-4 9-6-1-6-9Z" fill="#162934"/><circle cx="-4" cy="-57" r="5" fill="${skin}"/>
 <path d="M-20-70q1-23 23-22 18 2 20 21L33-68v4h-55Z" fill="#ff803c"/><path d="M-18-70h37m-13-17 1 12" stroke="#ffc18a" stroke-width="3"/>
 <path d="M5-62h18l-2 7h-12Z" fill="#8acee1" stroke="#203845" stroke-width="2"/>
 <g id="${flip===1?'prepArm':'machineArm'}"><path d="M-18-18l15 21 41-14" stroke="#162d3e" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
 <path d="M-18-19l15 20 39-13" stroke="${jacket}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M37-13l9-2" stroke="#fcf1d5" stroke-width="14" stroke-linecap="round"/></g></g>`;
 return `<svg class="factory" viewBox="0 0 960 292" role="img" aria-label="Two operators stay at their stations. Preparation checks and stages blank B while machining works on A.">
 <defs>
  <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" stroke="#3b5565" stroke-width="1" fill="none" opacity=".27"/></pattern>
  <pattern id="rollers" width="18" height="16" patternUnits="userSpaceOnUse"><circle cx="9" cy="8" r="6" fill="#567180"/><circle cx="9" cy="8" r="2" fill="#132d3d"/></pattern>
  <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#335465"/><stop offset="1" stop-color="#0d2431"/></linearGradient>
 </defs>
 <rect width="960" height="292" fill="#0a1c28"/><rect width="960" height="292" fill="url(#grid)"/>
 <path d="M478 20V270" stroke="#63828f" stroke-dasharray="4 7"/>
 <g fill="#c6d6dd" font-family="ibm-plex-mono" font-size="17" letter-spacing="2"><text x="25" y="33">PREPARATION</text><text x="505" y="33">MACHINING</text></g>
 <path d="M28 257H934" stroke="#607786" stroke-width="2"/>
 <g fill="#284352"><path d="M85 210h15v46H85zm306 0h15v46h-15zM770 210h15v46h-15zm118 0h15v46h-15z"/><path d="M86 236h309v6H86z"/></g>
 <path d="M526 247V74l18-15h227v189z" fill="#607e87"/><path d="M526 74h225v180H526z" fill="#dbe4df"/><rect x="540" y="84" width="193" height="125" rx="4" fill="url(#glass)" stroke="#163342" stroke-width="5"/>
 <path d="M555 101h163m-148 6v91m137-91v91" fill="none" stroke="#607f89" stroke-width="5"/>
 <path d="M774 92h27v82h-27z" fill="#617580"/><rect x="752" y="87" width="54" height="83" rx="3" fill="#9eb3b7"/>
 <rect x="759" y="96" width="40" height="34" rx="1" fill="#0a2533"/>
 <path d="M762 117l6-3 6 6 10-13 12 3" fill="none" stroke="#9ae6bc" stroke-width="3"/>
 <circle cx="769" cy="148" r="5" fill="#0c7358"/><circle cx="788" cy="148" r="6" fill="#bd4122"/>
 <path d="M725 59V42" stroke="#9aaeb5" stroke-width="6"/><rect id="machineLamp" x="716" y="33" width="18" height="18" rx="3" fill="#9ae6bc"/>
 ${person(858,147,'#5182a0','#ce9067',-1)}
 ${person(128,157,'#158770','#e1a47d',1)}
 <rect x="54" y="201" width="855" height="25" rx="4" fill="#365568"/><rect x="58" y="204" width="846" height="18" fill="url(#rollers)"/>
 <path d="M54 199H909" stroke="#c1d7de" stroke-width="4"/>
 <path d="M526 226h225v29H526z" fill="#afbfbe"/><path d="M550 234h72m-72 7h72m-72 7h72" stroke="#5d7780" stroke-width="3"/>
 <path d="M323 178v16h110v-16" stroke="#52ca99" fill="none" stroke-width="4" stroke-dasharray="6 5"/>
 <g id="ticket" transform="translate(178 110)"><rect width="37" height="46" rx="3" fill="#f3eddf"/><path d="M7 11h22M7 18h15" stroke="#395768" stroke-width="3"/><path id="ticketMark" d="M9 31l6 6 14-14" stroke-linecap="round" stroke-linejoin="round" stroke="#147059" stroke-width="4" fill="none"/></g>
 ${blank('inMachine','A','#b6cddb','#60808d')}${blank('nextBlank','B','#ff9355','#a84924')}
 <g id="toolHead"><rect x="-22" y="88" width="44" height="29" fill="#93b3bd"/><path d="M-15 117H15L9 135H-9z" fill="#cfdee3"/><path d="M0 135v21" stroke="#a9c5cd" stroke-width="6"/><path d="M-6 153h12" stroke="#ffe0a6" stroke-width="3"/></g>
 <g id="shiftTicket"><rect width="172" height="37" rx="6" fill="#ff864b"/><text x="86" y="25" text-anchor="middle" fill="#142735" font-size="20" font-weight="700">${m?m+' s of setup':'Check & stage'}</text></g>
 <g fill="#b4ccd6" font-size="17" font-weight="700" text-anchor="middle"><text x="222" y="281">Next blank</text><text x="378" y="281">Ready</text><text x="641" y="281">Machine</text></g>
 </svg>`
}
function setup(){
 let chosen=move;
 panel('Shift 2  /  Setup trial','<div class="workDemo"><div class="row spread"><h2>Prepare B while A runs</h2><div class="controls">'+[5,10,15].map(m=>btn('shift'+m,m+' s','control small')).join('')+btn('showAgain','Replay ↻','secondary small')+'</div></div><div id="floor"></div><div class="cycleStats" id="cycleStats"></div><p id="actionLine" class="good"></p><div class="muted foot">Illustrative timing for new blanks. Same crew, same cutting speed. A time study must confirm the setup time.</div></div>');
 mountFactory(chosen)
}
function mountFactory(chosen){
 const inline=chosen===0;
 function playSetup(m){
  chosen=m;
  if(!inline)[5,10,15].forEach(i=>{ $('shift'+i).classList.toggle('on',i===m);$('shift'+i).setAttribute('aria-pressed',String(m===i)) });
  $('floor').innerHTML=factory(m);
  const el=$('floor').firstElementChild, start=performance.now();
  const partA=$('inMachine'),partB=$('nextBlank'),arm=$('prepArm'),op=$('machineArm'),bit=$('toolHead'),badge=$('shiftTicket'),tickMark=$('ticketMark');
  const place=(item,x,y)=>item.setAttribute('transform','translate('+x+' '+y+')');
  const steps=(v,a,b)=>{let x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x)};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!inline)$('cycleStats').innerHTML='<div>Preparation <b>27 → '+(27+m)+' s</b></div><div>Machining <b>70 → '+(70-m)+' s</b></div><div>Total work <b>97 s</b></div>';
  function draw(now){
   if(!el.isConnected||(!inline&&!$('drawer').open))return;
   const t=reduce?4000:Math.min(4000,Math.max(0,now-start));
   const x=steps(t,120,930),b=steps(t,1300,2250),out=steps(t,2420,3200),feed=steps(t,3050,3930);
   place(badge,755-496*x,15+23*Math.sin(Math.PI*x));
   place(partB,259+b*119+feed*260,197);place(partA,638+out*264,197);
   place(bit,638+(t<2150?21*Math.sin(t/190):0),2-28*steps(t,2050,2400)+28*steps(t,3810,4000));
   arm.setAttribute('transform','rotate('+(-21*Math.sin(steps(t,600,1520)*Math.PI)+34*Math.sin(steps(t,1420,2080)*Math.PI))+' -18 -18)');
   op.setAttribute('transform','rotate('+(-19*Math.sin(steps(t,2080,3240)*Math.PI))+' -18 -18)');
   tickMark.setAttribute('opacity',steps(t,800,1020));
   $('machineLamp').setAttribute('fill',t>2300&&t<3800?'#ff8b4e':'#9ae6bc');
   $('actionLine').textContent=t<1100?'Move the job check and staging to preparation.':t<2450?'The operator checks the ticket and stages B while the machine works on A.':t<3170?'A is finished. B is already waiting at the machine.':inline?'B is ready as soon as A leaves the machine.':'B can start sooner. The machine is free '+m+' seconds earlier per cycle.';
   if(t<4000)requestAnimationFrame(draw)
  }
  draw(start)
 }
 if(!inline)for(const i of [5,10,15])on('shift'+i,()=>playSetup(i));
 on('showAgain',()=>playSetup(chosen));playSetup(chosen)
}

function swapReplay(){
 panel('Module 4  /  Transaction replay','<h2>The original 250 IDs are back</h2><p>SQLite blocked the replacement. The app rolled back the entire swap.</p>'+
 '<div class="swapSteps"><div><small>01 &nbsp; REMOVE</small><h3>0329</h3>249 left temporarily</div><div><small>02 &nbsp; TRIGGER</small><h3>0326</h3>Insert blocked</div><div><small>03 &nbsp; ROLLBACK</small><h3>250 IDs</h3>0329 restored</div></div>'+
 '<div class="controls">'+btn('seeAudit','View dispatch log')+'</div>');
 on('seeAudit',auditLog)
}

function challenges(){
 panel('Questions  /  Separate simulation tests','<h2>Would the plan still work?</h2><p>Let the customer change one assumption. Each test keeps the main pickup lists intact.</p><div class="sceneList">'+
 btn('qGauge','What if QC corrects the gauge record?','primary')+
 btn('qRelease','What if we release only 400 blanks?')+
 btn('qStress','What if we lose 30 minutes or run short of blanks?')+
 btn('qEvidence','Open the original trial evidence')+'</div>');
 on('qGauge',gauge);on('qRelease',releaseTest);on('qStress',()=>stress('standard'));on('qEvidence',()=>proof(6))
}
const returnQ=()=>btn('returnQ','← All questions','secondary small');
function gauge(){
 const show=()=>{
  const m=one("SELECT COUNT(*) n, SUM(status='eligible') ok FROM manifest LEFT JOIN release_check USING(specimen_id)");
  const affected=ask("SELECT specimen_id,measured_s,status FROM manifest LEFT JOIN release_check USING(specimen_id) WHERE status IS NOT 'eligible' ORDER BY measured_s");
  return {n:m.n,ok:m.ok,affected}
 };
 const initial=show();
 function view(changed){
  let test=initial;
  if(changed){
   db.run('SAVEPOINT test_alert');
   try{
    db.run('UPDATE incident SET last_good_s=360*60 WHERE shift_id=?',['pilot-01']);
    test=show()
   }finally{db.run('ROLLBACK TO test_alert; RELEASE test_alert')}
   guard(JSON.stringify(show())===JSON.stringify(initial),'Unexpected change to the original pickup');
  }
  panel('What if?  /  Temporary SQLite test','<h2>'+(changed?'The list still has '+test.n+' IDs. Can it leave?':'What if the last good record is missing?')+'</h2>'+
   '<p>'+(changed?'QC can verify only the check at minute 360. SQLite checked the same IDs against the longer exposure window.':'The list is full. QC calls again. The minute 390 check cannot be verified. The last trusted check was at minute 360, and the gauge failed at minute 450.')+'</p>'+
   '<div class="math">'+stat(test.n,'On the list')+'<span>−</span>'+stat(test.affected.length,'Held')+'<span>=</span>'+stat(test.ok,'Eligible','good')+'</div>'+
   '<div class="controls">'+btn('alter',changed?'Restore minute 390':'Recheck the same IDs','primary')+returnQ()+'</div>'+
   (changed?'<p class="alertText">Stop this pickup. '+test.affected.length+' more housings need QC clearance or replacement.</p><details><summary>Show the affected IDs</summary>'+table(['Housing','Inspection minute','Status'],test.affected.map(a=>[a.specimen_id,(a.measured_s/60).toFixed(2),a.status]))+'</details>':'')+'<p class="muted">This test runs inside a temporary transaction. The original delivery plan stays unchanged.</p>');
  on('alter',()=>view(!changed));on('returnQ',challenges)
 }
 view(false)
}
function releaseTest(){
 panel('What if?  /  Same pilot, fewer releases','<h2>A shorter queue. More boxes?</h2><p>The order stays at 600. Defer some blanks before the first shift. Keep the same timing and first parts.</p>'+
 table(['Released','Deferred','Waiting','Packed','Clear after hold'],review.release.map(r=>[r.released,r.deferred,r.waiting,r.packed,r.clear]),2)+
 '<p>Releasing 400 cut the queue from 226 to 26. The same 293 housings were packed. All 120 paired first shifts produced identical packed IDs within each pair.</p><p class="muted">These are saved first-shift tests. Deferred blanks need a new plan for the next shift.</p>'+returnQ());
 on('returnQ',challenges)
}
function stress(mode){
 const list=[['standard','Original plan'],['plus30','Extra 30 min stop'],['only200','Only 200 blanks'],['extra','500 fresh runs']];
 const rows=review.sensitivity.filter(x=>x.scenario===(mode==='extra'?'standard':mode)&&[0,5,10,13,15].includes(+x.move)&&(mode!=='extra'||review.extra[x.move]!==undefined));
 const notes={standard:'The original 500 runs include enough new stock for up to 250 blanks. Compare the plan with one extra stop or fewer blanks.',plus30:'A stop from minute 300 to 330 pushes 30 of the 500 runs below target at 15 seconds.',only200:'With 200 new blanks available, 10 and 15 seconds both reach the target in 271 runs. Faster machining cannot replace missing material.',extra:'On a fresh run with seed 649, moving 13 seconds delivered '+review.example[13]+'. Moving 15 delivered '+review.example[15]+'.'};
 panel('What if?  /  Second shift','<h2>How often do we reach 350?</h2><div class="controls">'+list.map(([id,n])=>btn('s'+id,n,'control small'+(mode===id?' on':''))).join('')+'</div><p>'+notes[mode]+'</p>'+
 table(['Setup moved','Reached 350','Missed target','Success rate'],rows.map(r=>{let n=mode==='extra'?review.extra[r.move]:+r.hit350;return [r.move+' s',n+' / 500',500-n,(n/5).toFixed(1)+'%']}),rows.length-1)+
 '<p class="muted">Saved simulations of the same shift handoff. Each test changes one condition. The 13-second option was tested separately for this review.</p>'+returnQ());
 list.forEach(([id])=>on('s'+id,()=>stress(id)));on('returnQ',challenges)
}

function boot(){
 on('next',forward);on('prev',()=>{if(page===3&&trial){trial=false;render()}else if(page>0){page--;trial=page===3;render()}});
 on('scenes',scenes);on('team',team);on('proof',()=>page===3&&!trial?method():proof([0,1,3,6,3,4,6][page]));
 on('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());
 on('close',()=>$('drawer').close());
 on('restart',()=>{panel('New round','<h2>Clear this rehearsal?</h2><p>This resets all holds, readings and decisions in this tab.</p>'+btn('confirm','Start a fresh shift','primary'));on('confirm',()=>{$('drawer').close();reset()})});
 document.addEventListener('keydown',e=>{if($('drawer').open||e.target.tagName==='INPUT'||e.repeat)return;
 if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click();if(e.key.toLowerCase()==='e')$('proof').click();if(e.key.toLowerCase()==='t')team()});
 reset();
 const firstScene=new URLSearchParams(window.location.search).get('scene');
 if(firstScene==='3'){hold();page=2;render()}
 if(firstScene==='4'||firstScene==='5'){
  hold();for(const r of ranked()){const id=r.specimen_id.slice(-4);inspect(id);inspect(id)}
  page=Number(firstScene)-1;render();
  const show=new URLSearchParams(location.search).get('show');
  if(page===3&&(show==='setup'||show==='trial')){trial=true;render();if(show==='setup')setup()}
  if(page===3&&show==='method')method();
 }
}
initSqlJs().then(m=>{engine=m;boot()}).catch(e=>{$('space').textContent='Pilot could not load. Use the printed fallback. '+e.message;console.error(e)})
