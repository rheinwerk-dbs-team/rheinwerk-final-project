# The 250th Housing

[Open the fair materials](../presentation/fair/README.md) · [Story](STORYLINE.md)

Gaber owns the customer decision and the clock. Nassar leads the production analysis. Lyon handles quality, Mohamed tests process changes, Adam checks the database, and Mahmoud compares simulated shifts. Allow ten minutes for the pitch and five for questions. The Evidence button shows supporting records in place. Press Escape to return. Press Home between groups. Use the PDF if the browser fails.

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

## Screen 9 · 6:45–9:45   Nassar, then Gaber

**Nassar, 6:45–8:15** · Was machining slow on one unlucky day? Adam kept the 2,240 station visits separate from the housing count. We grouped those visits into five rows, one per station. For example, 373 finished machining, 226 were waiting and one was active. That accounts for all 600 arrivals there.

Mahmoud also ran 120 shifts on the original line. Every shift ended with between 222 and 231 housings waiting at machining. DuckDB read our Parquet history, and its five totals matched the SQLite report. That checks the reporting process. It also tells us that the queue keeps forming in the simulation. These baseline runs are separate from the second-shift trials.

**Gaber, 8:15–9:45** · In the example shift, moving ten seconds looked good enough. We tried the same 500 future shifts for each option. Ten seconds missed the target 80 times. Fifteen reached it every time. That is why we want to test 15 seconds first.

The first 250 are clear. We still owe 350. We need a staffed second shift, enough blanks and a verified gauge. Mohamed will time the ticket check and staging at preparation. We will check the queue there as well as at machining. If preparation needs more time than it has, we need to adjust the plan. Lyon will verify quality before the second pickup.

Would you approve that trial? Leave the results visible for questions. Stop at minute ten.

**Evidence**

Use the Evidence view on screen 8 for all 2,000 trial results grouped by setup time. Screen 9 compares station reports. The full demo includes the proposed pickup lists and the duplicate-ID check. If the browser fails, use the nine-page PDF.

## Questions · 10:00–15:00

Gaber handles the customer decision and Nassar covers the technical checks. Use the shared [evidence files](../presentation/fair/README.md) for detailed questions.
