"""What-if only. Simulate shift 2 after the seed-42 incident, excluding all held units."""
import csv,random
from pathlib import Path
import pilot

def draws(seed):
    r=random.Random(seed)
    f=random.Random(f"{seed}:fit")
    for number in range(1,851):
        durations=[r.randint(*k) for k in [(23,31),(62,78),(30,40),(20,28),(16,24)]]
        width=50000+round(r.gauss(0,65))
        fit=120+round(f.gauss(0,22))
        yield number, durations, width, fit

# Fixed handoff. 373 remains on hold. 374 has 7 seconds left at machining.
handoff=pilot.shift_rows(42)['operation']
assert [i for i,s,a,b,c in handoff if s=='machining' and b is None]==list(range(375,601))
assert (374,'machining',16813,26935,None) in handoff
first=list(draws(42))[373]
assert first[1][1]-(27000-26935)==7

def run(jobs,move):
    prep=machine=assembly=0
    inspection=50*60 # reserve a minute for each pending review. None count towards the 350.
    pack=11 # 373 finishes packing but remains excluded
    completed=[]
    failed=0
    for part,(p,m,a,q,k),w,f in jobs:
        if part==374:
            machine=7
        else:
            # Queued items need only the transferred task. 250 extra blanks
            # become available every 45 seconds starting at shift 2 time zero.
            ready=max(prep,(part-601)*45) if part>600 else prep
            prep=ready+move+(p if part>600 else 0)
            start=max(prep,machine)
            machine=start+m-move
            for b,e in pilot.MACHINING_STOPS:
                if b<=start<e:
                    start=e
                    machine=start+m-move
                elif start<b<machine:
                    machine+=e-b
        assembly=max(machine,assembly)+a
        inspection=max(inspection,assembly)+q
        if inspection>27000:break
        if not (49900<=w<=50100 and 80<=f<=160):
            failed+=1
            continue
        pack=max(pack,inspection)+k
        if pack<=27000:completed.append((part,pack,w,f))
    return completed,failed

results=[]
for seed in range(42,542):
    jobs=[first]+list(draws(seed))[374:]
    for move in [0,5,10,15]:
        packed,rejected=run(jobs,move)
        results.append((seed,move,len(packed),rejected,packed[349][1] if len(packed)>=350 else None))
        if seed==42:
            # One timestamp per accepted and packed housing for the race display.
            with Path('finish-%s.csv'%move).open('w',newline='') as stream:
                writer=csv.writer(stream)
                writer.writerow(('part_id','pack_finish_s','width_um','fit_um'))
                writer.writerows(packed)
            print(results[-1],sum(item[0]<=600 for item in packed[:350]))
            if move==15:
                with Path('proposed-next-350.csv').open('w',newline='') as file:
                    out=csv.writer(file)
                    out.writerow(('part_id','pack_finish_s','width_um','fit_um'))
                    out.writerows(packed[:350])
with Path('capacity.csv').open('w',newline='') as file:
    out=csv.writer(file)
    out.writerow(('future_seed','transfer_s','packed_passes','failed','seconds_to_350'))
    out.writerows(results)
for move in [0,5,10,15]:
    counts=[r[2] for r in results if r[1]==move]
    print(move,min(counts),max(counts),sum(counts)/len(counts),sum(n>=350 for n in counts))
