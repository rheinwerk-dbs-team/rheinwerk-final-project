# The 250th Housing

[Open the fair materials](../presentation/fair/README.md) · [Story](STORYLINE.md)

Gaber owns the customer decision and the clock. Nassar leads the production analysis. Lyon handles quality, Mohamed tests process changes, Adam checks the database, and Mahmoud compares simulated shifts. Allow ten minutes for the pitch and five for questions. Press Home between groups. Use the PDF if the browser fails.

## Screen 1 · 0:00–1:00   Gaber, project owner

You’re the customer. Your first truck is at our gate. You ordered 600 aluminium housings for a new product, and your assembly team needs 250 right now. We ran a pilot on our existing line. The packing team counted 293 boxes. Would you sign for the first 250?

Pause for a show of hands.

I’m Gaber, responsible for the delivery promise. Nassar runs production and will walk us through the line. Lyon can stop a shipment on quality grounds, Mohamed tests process changes, Adam looks after the database and Mahmoud checks our capacity. This is a simulated case. Just before you sign, Lyon calls.

**Evidence**

RheinWerk pilot, seed 42. The Python generator and SQLite loader are in source/pilot/pilot.py. First-shift totals are in evidence/part-1/report-pilot-01.txt. Truck artwork comes from the team demo.

## Screen 2 · 1:00–1:45   Gaber

The gauge failed its end-of-shift check. Its last good check was at minute 390 of a 450-minute shift. We cannot tell exactly when the readings became unreliable. Which boxes do we hold?

We matched the last hour of inspections to packing records by housing ID. Of 52 inspections, seven parts had already failed and one was still being packed. That left 44 boxes to hold. A hold means we need another measurement. It does not mean all 44 are defective. Now we are one short.

**Evidence**

The 250th Housing, quality alert. The release_check view in source/dispatch.sql combines packing status and the incident window. The failed gauge is a scenario assumption.

## Screen 3 · 1:45–2:30   Gaber

Which two should Lyon check first? We ranked the 44 held housings by how close their original readings were to either limit. The allowed range was 80 to 160 micrometres. A small measurement error could change the decision near either edge.

0329 was only one micrometre above the minimum. 0326 was five below the maximum. Another part, 0365, had the same five-micrometre gap. We picked 0326 first because it was inspected earlier. The two results were still unknown when we ranked them. This is a priority rule, not a probability of failure.

**Evidence**

SQLite view recheck_priority in source/dispatch.sql. MIN(original_fit - lower_limit, upper_limit - original_fit) gives margin_um. ROW_NUMBER() OVER (ORDER BY margin_um, measured_s, specimen_id) fixes the order. The live version also enforces that order with require_next_recheck.

## Screen 4 · 2:30–3:10   Gaber

Lyon used a second gauge. 0329 measured 84, inside the range. Quality cleared it as the 250th housing. That met the pickup quantity. We also checked 0326 as part of the quality review. Its old label said pass, but the independent reading was 165, five above the upper limit.

That is why we follow this particular ID. We now have a packed housing with a passing label and a failing recheck. What if someone reads only the old label? The other 42 packed housings stay on hold.

**Evidence**

The 250th Housing, dispatch sequence. Scripted QC-02 readings in simulatedReadings. Original test_measurement rows are retained separately from recheck. Limits are inclusive.

## Screen 5 · 3:10–4:10   Gaber, then Nassar

Imagine that somebody scans 0326 using that old label. We deliberately tried to replace the approved 0329 with 0326. In one transaction we removed 0329. For a moment there were 249 IDs. The release_gate trigger checked eligibility before the new insert and rejected it.

The application then explicitly rolled back the transaction. We compared the complete sorted set of IDs before and after the test. They matched exactly. Counting to 250 alone would not have caught a wrong substitution.

Gaber to Nassar: The truck can take its 250. How do we produce the other 350 on this line?

**Evidence**

The 250th Housing, rollbackTest() and source/dispatch.sql, release_gate. The trigger uses RAISE(ABORT) for the insert. The application separately executes ROLLBACK and verifies exact manifest membership.

## Screen 6 · 4:10–4:55   Nassar, operations lead

I’m Nassar. We missed the goal of 600 accepted housings in one shift. Of the 600 released, 293 were packed, 79 failed inspection and 228 were unfinished. We grouped the operation records by station.

Of the unfinished parts, 226 were still waiting for machining. One was on the machine and one was in packing. Every other station had zero waiting. A new blank arrived every 45 seconds, while the machine needed about 70 seconds before downtime. That explains why the queue kept growing.

**Evidence**

Pilot 01, station_report.sql and evidence/part-5/station-report.csv. Machining duration ranges from 62 to 78 seconds. Two scheduled stops total 14 minutes. The team assessed all stations, independently of the 0326 quality case.

## Screen 7 · 4:55–5:40   Nassar

Mohamed proposed moving two setup tasks. While the machine cuts housing A, the preparation operator checks the job ticket for blank B and stages it. B is ready when A comes out. We have the same people and cutting speed.

The 600 simulated preparation visits averaged 27.05 seconds. With 45 seconds between blanks, we had 17.95 seconds on average. We chose five-second steps up to 15. Twenty exceeds the average gap. We still need to time the two tasks. A 31-second preparation cycle plus 15 would take 46, so watch for a new queue.

If the animation is static, point to A on the right and B on the left.

**Evidence**

The 250th Housing, prepSQL and factory walkthrough. AVG(finished_s - started_s) over completed preparation visits. Only station totals were recorded. The transferred tasks are a proposal.

## Screen 8 · 5:40–6:45   Nassar

How often do we get 350 accepted housings in the next shift? Mahmoud ran the same 500 future scenarios for each option. In each trial, every second saved at machining was added to preparation. We used the same quality limits, the same downtime and a 50-minute allowance for quality reviews. We excluded all held parts.

The original process reached 350 zero times. Moving five seconds worked twice. Ten worked 420 times. That leaves 80 missed pickups. Fifteen worked in all 500 of these runs, so that is the option we would test first. These are simulation outcomes. They cannot guarantee the next real shift.

**Evidence**

source/pilot/capacity.py and capacity.csv. The handoff starts with 226 queued and one part already machining. Up to 250 new blanks arrive at 45-second intervals. SELECT seconds, SUM(packed >= 350), COUNT(*) FROM moves GROUP BY seconds. Seeds 42 through 541.

## Screen 9 · 6:45–8:25   Nassar

Before we recommend a change, we need to know we can trust the numbers. Adam kept each operation as its own record. One housing can visit multiple stations. Counting all 2,240 visits as housings would greatly overstate production.

For the pilot, we built one summary row per station. The query counted finished, waiting and active visits separately. For example, 373 finished machining, 226 were waiting and one was active. That accounts for all 600 arrivals there. We counted downtime separately so we would not multiply a single stop by the number of parts.

Mahmoud also ran 120 simulated shifts with the original process. We saved station summaries in Parquet. DuckDB read that file, and we compared the five station totals to the SQLite calculation. All five matched. Each baseline shift ended with between 222 and 231 housings waiting at machining.

The checks answer different questions. Matching totals tells us the reports agree. Repeated queues tell us the bottleneck persists in this model. We still need the physical trial.

Hand back to Gaber for the customer decision.

**Evidence**

source/pilot/station_report.sql, station_report.py, reporting_history.py and evidence/part-6/station-history.parquet. The pilot has 600 + 600 + 373 + 373 + 294 = 2,240 station visits. History covers 120 original-process shifts, separate from the 500 capacity trials per option.

## Screen 10 · 8:25–9:45   Gaber. Leave 15 seconds for the audience to respond.

You asked for 600 housings in one shift. We missed that commitment. There are 250 verified housings we can release now. The remaining 350 are a production plan. We have checked that the proposed lists have 600 distinct IDs, so no housing appears twice. A planned ID is not a finished product.

We need a second staffed shift, a verified gauge and enough new blanks. First, Mohamed must confirm that 15 seconds of work can actually move without creating another queue. Quality must clear every housing before it goes on the second truck. If the trial falls short, we revise the pickup time with you.

Would you take the first 250 now and let us confirm the second pickup after that trial?

Pause for the vote. Invite questions. If asked for detail, use the saved evidence for the relevant module. The slides contain the complete demonstration if the application is unavailable.

**Evidence**

The 250th Housing, validateIDs() and verifyPlan(). The proposal combines 250 cleared IDs with 350 distinct simulated IDs under the 15-second scenario. The model does not count any remaining held stock toward the second pickup.
