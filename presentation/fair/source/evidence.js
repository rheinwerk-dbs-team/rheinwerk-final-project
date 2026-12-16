// The evidence view replaces the slide in place. All queries run against the embedded pilot.
let showingEvidence=false;
function setEvidence(open){
 showingEvidence=open;
 $('evidence').setAttribute('aria-pressed',String(open));
 $('evidence').textContent=open?'Back to pitch':'Evidence';
}
function toggleEvidence(){
 if(showingEvidence){go(page);return}
 cancelAnimationFrame(frame);clearTimeout(loop);
 setDatabase(false);setEvidence(true);
 $('space').innerHTML='<article class="proofSheet">'+label()+proofFor(page)+'</article>';
 window.scrollTo(0,0);
}
function proofFor(i){
 const sql=q=>'<pre>'+esc(q)+'</pre>';
 const proof=(heading,text,detail)=>'<h1>'+heading+'</h1><p class="lede">'+text+'</p>'+detail;
 const schema=name=>scalar('SELECT sql FROM sqlite_master WHERE name=?',[name]);
 const result=(q,heads)=>table(heads,ask(q).map(r=>Object.values(r)));
 const query=(q,heads)=>sql(q)+result(q,heads);
 switch(i){
 case 0:{
  const q=`SELECT COUNT(*) AS released, SUM(packed) AS packed,
       SUM(original_quality='fail') AS rejected
FROM release_check WHERE phase='pilot'`;
  return proof('How many housings did we finish?','Python generated eight CSVs for a 450-minute shift with seed 42. We loaded them into SQLite twice to check that replay added no duplicate rows. The three prototypes are separate.',query(q,['Released','Packed','Rejected'])+'<p>Of 600 released, 293 finished packing, 79 failed inspection and 228 were unfinished.</p>')
 }
 case 1:{
  const q=`SELECT specimen_id, measured_s, original_fit, original_quality, packed
FROM release_check WHERE exposed=1 ORDER BY measured_s`;
  return proof('Which inspections did the alert cover?','We joined the fit test and packing operation by housing ID. The last good gauge check was at minute 390. The next check failed at minute 450. Of 52 inspections in that interval, 7 had failed and 1 was still in packing. That left 44 packed housings to hold.',query(q,['ID','Time (s)','Fit (µm)','First result','Packed (1 = yes)'])+sql(schema('release_check')))
 }
 case 2:{
  const q=`SELECT priority, specimen_id, original_fit, margin_um, measured_s
FROM recheck_priority ORDER BY priority`;
  return proof('How we ranked all 44 holds','First calculate the smaller gap to 80 or 160 µm. Sort from smallest to largest, then by earlier inspection and finally by ID. The two smallest gaps got the first checks. This rule uses only the original measurements.',sql(schema('recheck_priority'))+result(q,['Rank','ID','Fit (µm)','Gap (µm)','Inspection (s)'])+sql(schema('require_next_recheck')))
 }
 case 3:{
  const q=`SELECT specimen_id, original_fit, new_fit, status
FROM recheck_priority WHERE new_fit IS NOT NULL ORDER BY priority`;
  return proof('Which reading changed the decision?','The independent readings are simulated. SQLite keeps both measurements. An exposed housing needs a passing recheck in the inclusive 80–160 µm range and an approval. The other 42 packed housings stay on hold.',query(q,['Housing','First (µm)','Second (µm)','Current status'])+sql(schema('release_check')))
 }
 case 4:{
  const q=`SELECT specimen_id, original_fit, new_fit, status,
       specimen_id IN (SELECT specimen_id FROM manifest) AS on_list
FROM release_check WHERE specimen_id IN ('pilot-0326','pilot-0329')`;
  return proof('What prevented the wrong ID from being added?','The old label says pass. Before each insert, the trigger checks the current release status for that ID. A 165 µm recheck makes 0326 ineligible. SQLite aborts that insert. The app then runs ROLLBACK to undo the earlier removal of 0329.',result(q,['ID','First (µm)','Recheck (µm)','Status','On list (1 = yes)'])+
  '<p class="good">'+esc(scalar("SELECT event FROM audit WHERE event LIKE 'A bad swap%'"))+'</p>'+sql(schema('release_gate'))+
  sql("BEGIN;\nDELETE FROM manifest WHERE specimen_id='pilot-0329';\nINSERT INTO manifest VALUES ('pilot-0326');  -- rejected by the trigger\nROLLBACK;  -- the app restores 0329")+
  '<p>This test protects the electronic pickup list. Physical loading still requires staff to scan each box and match it to that list.</p>')
 }
 case 5:{
  const q=`SELECT station, COUNT(*) AS arrivals, SUM(started_s IS NULL) AS waiting,
       ROUND(AVG(COALESCE(started_s, 27000) - arrived_s) / 60.0, 2) AS mean_wait_min
FROM operation GROUP BY station ORDER BY waiting DESC, station`;
  return proof('Which station had a queue at cutoff?','Every operation records arrival and start times. A missing start means the part arrived but was still waiting at the end of 27,000 seconds. For those parts the wait runs up to the cutoff. We compared every station, including zero queues.',query(q,['Station','Arrivals','Waiting','Mean wait (min)'])+'<p>Of 228 unfinished housings, 226 were waiting, one was machining and one was packing.</p>')
 }
 case 6:
  return proof('Why 5, 10 and 15 seconds?','We averaged '+prep.n+' preparation visits. A blank arrived every 45 seconds. Preparation averaged '+prep.prep.toFixed(2)+' seconds, leaving '+(prep.interval_s-prep.prep).toFixed(2)+' seconds. We chose five-second steps up to 15. We still need to measure the two tasks separately.',
   table(['Setup moved','Average prep','Model machining','Average time left'],scenarios.map(t=>[t.seconds+' s',(prep.prep+t.seconds).toFixed(2)+' s',(70-t.seconds)+' s',(prep.interval_s-prep.prep-t.seconds).toFixed(2)+' s']))+
   '<p>The longest preparation took '+prep.longest+' seconds. Adding 15 would take '+(prep.longest+15)+' seconds, so check for a new queue. The model keeps cutting speed and quality limits unchanged.</p>'+sql(prepSQL));
 case 7:{
  const q=`SELECT seconds, MAX(CASE WHEN seed=42 THEN packed END) AS example,
       SUM(packed >= 350) AS successes, SUM(packed < 350) AS misses,
       COUNT(*) AS trials
FROM moves GROUP BY seconds ORDER BY seconds`;
  return proof('Why test 15 seconds first?','The animation replays one simulated second shift. For the decision, Python ran each option on the same 500 seeds, 42–541. That gives 2,000 runs. SQLite counted the shifts with at least 350 accepted and packed housings.',query(q,['Moved (s)','One shift','Reached 350','Missed 350','Runs'])+
  '<p>Both 10 s and 15 s worked in the example. Only 15 s worked in all 500 trials. This result depends on the model. We assumed one more staffed shift, up to 250 new blanks, a verified gauge, 50 minutes for reviews and 14 minutes of machining downtime.</p>')
 }
 case 8:
  return proof('Did the original bottleneck persist?','We grouped '+visits.toLocaleString('en-US')+' pilot visits into five station rows. They matched the original SQLite records. For the 120 simulated baseline shifts, the five SQLite totals matched the saved DuckDB results from Parquet. These baseline checks are separate from the 500 second-shift trials per option.',
   table(['Station','Finished','Waiting','Active'],queue.map(r=>[r.station,r.finished,r.waiting,r.active]),1)+
   '<p>Check the original line against its history.</p>'+query("SELECT COUNT(*) AS shifts, MIN(waiting) AS low, MAX(waiting) AS high\nFROM history WHERE station='machining'",['Shifts','Smallest queue','Largest queue'])+
   '<p>Only 250 are cleared now. We verified that the 350 planned IDs do not overlap the first pickup. Actual production and inspection still have to happen.</p>'+sql(bundle.rollup))
 }
}
