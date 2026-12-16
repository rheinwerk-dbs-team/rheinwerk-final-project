
// Read-only access to the completed simulated pilot. Navigation never advances the pitch.
let showingDatabase=false;
function setDatabase(active){
 showingDatabase=active;
 $('database').textContent=active?'Back to pitch':'Database';
 $('database').setAttribute('aria-pressed',String(active));
}
function toggleDatabase(){
 if(showingDatabase){go(page);return}
 cancelAnimationFrame(frame);clearTimeout(loop);
 setEvidence(false);setDatabase(true);
 $('space').innerHTML=`<article id="dbSheet" class="proofSheet">
 <div class="tag">SQLite &nbsp; / &nbsp; After both rechecks</div>
 <div class="dbTools"><h1>Pilot database</h1>
 <button id="saveDB" class="secondary small">Download .sqlite ↓</button></div>
 <div class="dbNav"><button id="traceTab">Trace a housing</button><button id="tableTab">Browse tables</button></div>
 <div id="dbBody"></div></article>`;
 $('traceTab').onclick=showTrace;
 $('tableTab').onclick=browseTables;
 $('saveDB').onclick=()=>{
  // SQL.js export reopens its connection, so restore the connection-level foreign key setting.
  const bytes=db.export();db.exec('PRAGMA foreign_keys=ON');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.sqlite3'}));
  link.download='RheinWerk-pilot.sqlite';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
 };
 showTrace();window.scrollTo(0,0)
}
function selectDbTab(name){
 for(const id of ['traceTab','tableTab'])$(id).setAttribute('aria-pressed',String(name===id))
}
const scrollTable=(heads,rows)=>'<div class="dataScroll">'+table(heads,rows)+'</div>';
function showTrace(){
 selectDbTab('traceTab');
 const presets=[['0326','Blocked'],['0329','Cleared'],['0600','Waiting'],['proto-02','Prototype']];
 $('dbBody').innerHTML=`<form class="dbTools" id="findForm">
 <label for="findID">Housing ID</label><input id="findID" autocomplete="off" maxlength="24" placeholder="0326 or proto-02" required>
 <button type="submit" class="primary">Look up</button></form>
 <div class="examples">${presets.map(([id,label])=>'<button data-housing="'+id+'">'+label+' · '+id+'</button>').join('')}</div>
 <div id="dbRecord" aria-live="polite"></div>`;
 const run=input=>{
  const raw=input.trim().toLowerCase();
  const id=/^(pilot-)?\d{1,4}$/.test(raw)?'pilot-'+raw.replace('pilot-','').padStart(4,'0'):raw;
  const r=one('SELECT * FROM release_check WHERE specimen_id=?',[id]);
  const output=$('dbRecord');
  if(!r){output.textContent='No matching ID. Try 0001 to 0600, or proto-01 to proto-03.';return}
  const picked=scalar('SELECT COUNT(*) FROM manifest WHERE specimen_id=?',[id]);
  const t=ask('SELECT * FROM test_outcome WHERE specimen_id=? ORDER BY test_code',[id]);
  const rank=one('SELECT priority,margin_um FROM recheck_priority WHERE specimen_id=?',[id]);
  const ops=ask('SELECT * FROM operation WHERE part_id=? ORDER BY arrived_s',[r.part_id]);
  const msg=r.phase==='prototype'?'Prototype sample. Excluded from the pilot and pickup.':
   r.status==='failed recheck'?'Recheck '+r.new_fit+' µm exceeded the '+r.upper_limit+' µm limit. SQLite blocked this ID.':
   picked?(r.new_fit!==null?'Recheck '+r.new_fit+' µm passed. ':'')+'Approved for the first pickup.':
   r.status==='hold'?'The gauge alert put this housing on hold. An independent recheck is pending.':
   r.status==='original reject'?'The housing failed the initial inspection. See the test results below.':
   !ops.length?'No station visit recorded.':ops.at(-1).started_s===null?'Waiting at '+ops.at(-1).station+' when the shift ended.':'Still at '+ops.at(-1).station+' when the shift ended.';
  const verdict=r.phase==='prototype'?'Prototype':picked?'On pickup list':'Off pickup list';
  output.innerHTML='<div class="dbResult"><h2>'+esc(id)+'</h2><strong class="'+(picked?'good':'')+'">'+verdict+'</strong></div>'+
   '<p>'+esc(msg)+(rank?' &nbsp; Priority #'+rank.priority+' of 44.':'')+'</p>'+
   '<h3>Quality checks &nbsp; <small>µm</small></h3>'+
   scrollTable(['Test','Allowed','Original','First result','Recheck'],t.map(x=>[x.test_code,x.lower_limit+'–'+x.upper_limit,x.value??'—',x.outcome,x.test_code==='fit'?(r.new_fit??'—'):'—']))+
   (ops.length?'<h3>Station history &nbsp; <small>seconds from shift start</small></h3>'+
   scrollTable(['Station','Arrival','Start','Finish','Wait (s)'],ops.map(o=>[o.station,o.arrived_s,o.started_s??'—',o.finished_s??'—',(o.started_s??27000)-o.arrived_s])):'')+
   '<details><summary>Show lookup SQL</summary><pre>SELECT * FROM release_check WHERE specimen_id = ?;\nSELECT * FROM test_outcome WHERE specimen_id = ? ORDER BY test_code;\nSELECT * FROM operation WHERE part_id = ? ORDER BY arrived_s;\nSELECT COUNT(*) FROM manifest WHERE specimen_id = ?;</pre></details>'
 };
 $('findForm').onsubmit=e=>{e.preventDefault();run($('findID').value)};
 for(const b of document.querySelectorAll('[data-housing]'))b.onclick=()=>{run($('findID').value=b.dataset.housing)};
 run($('findID').value=page===5?'0600':page===3?'0329':'0326')
}
function browseTables(){
 selectDbTab('tableTab');
 const objects=ask("SELECT name,type,sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name");
 const defaults=['part','release_check','recheck_priority','recheck','manifest','operation','station_report','moves','history'];
 $('dbBody').innerHTML=`<div class="dbTools">
 <label for="dbObject">Table or view</label><select id="dbObject">${objects.map((o,i)=>'<option value="'+i+'">'+esc(o.name)+' · '+o.type+'</option>').join('')}</select>
 <input id="dbSearch" type="search" aria-label="Filter rows" placeholder="Filter any column" maxlength="80"></div>
 <div class="dbTools pager"><span id="dbRange"></span><button id="earlier" class="secondary small">Previous</button><button id="later" class="secondary small">Next</button></div>
 <div id="dbTable"></div><details><summary>Show table or view definition</summary><pre id="definition"></pre></details>`;
 const limit=12;
 let offset=0,all=[],cols=[],filtered=[];
 const draw=()=>{
  $('dbRange').textContent=(filtered.length?offset+1:0)+'–'+Math.min(offset+limit,filtered.length)+' of '+filtered.length+' rows';
  $('earlier').disabled=offset===0;$('later').disabled=offset+limit>=filtered.length;
  $('dbTable').innerHTML=filtered.length?scrollTable(cols,filtered.slice(offset,offset+limit).map(r=>r.map(v=>v??'NULL'))):'<p>No matching rows.</p>';
 };
 const filter=()=>{
  const text=$('dbSearch').value.toLowerCase().trim();
  filtered=text?all.filter(row=>row.some(v=>String(v??'NULL').toLowerCase().includes(text))):all;
  offset=0;draw()
 };
 const load=()=>{
  const o=objects[$('dbObject').selectedIndex];
  const name='"'+o.name.replaceAll('"','""')+'"';
  const data=db.exec('SELECT * FROM '+name+(o.name==='recheck_priority'?' ORDER BY priority':''))[0];
  all=data?.values??[];cols=data?.columns??[];
  $('definition').textContent=o.sql;$('dbSearch').value='';filter()
 };
 $('dbObject').selectedIndex=Math.max(0,objects.findIndex(o=>o.name===defaults[page]));
 $('dbObject').onchange=load;$('dbSearch').oninput=filter;
 $('earlier').onclick=()=>{offset-=limit;draw()};$('later').onclick=()=>{offset+=limit;draw()};
 load()
}
