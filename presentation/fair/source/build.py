"""Rebuild the offline application from a fresh synthetic pilot, comparisons and scenario data."""
import csv, io, json, sqlite3, sys, tempfile, subprocess, base64, html
from pathlib import Path
from contextlib import closing, redirect_stdout

ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'pilot'))
import pilot
import reporting_history as history
import station_report as report

def require(test, message):
    if not test:
        raise ValueError(message)

def read(name):
    return (ROOT/name).read_text(encoding="utf-8-sig")

def records(path):
    with path.open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def build(tmp):
    import duckdb
    source=tmp/'pilot.db'
    pilot.generate(tmp,42)
    pilot.load(tmp,source)
    pilot.load(tmp,source)
    with redirect_stdout(io.StringIO()) as capture:
        pilot.report(source)
    require(capture.getvalue().strip()==read('evidence/part-1/report-pilot-01.txt').strip(),'baseline')
    require(len(list(tmp.glob('*.csv')))==8,'input file count')
    report.run(source,'pilot-01')
    history.verify_handoff(history.station_rows(source))
    with closing(sqlite3.connect(source)) as db:
        db.execute('pragma foreign_keys=on')
        require(not db.execute('pragma foreign_key_check').fetchall(),'foreign keys')
        db.executescript(read('dispatch.sql'))
        db.executescript(report.SCHEMA)
        db.execute("INSERT INTO station_report "+report.LIVE.replace('pilot.',''),{'shift':'pilot-01'})
        db.execute('CREATE TABLE moves(seed INTEGER, seconds INTEGER, packed INTEGER, failed INTEGER, finish INTEGER, PRIMARY KEY(seed,seconds)) STRICT')
        subprocess.run([sys.executable,str(ROOT/'pilot'/'capacity.py')],cwd=tmp,check=True)
        for r in records(tmp/'capacity.csv'):
            db.execute("INSERT INTO moves VALUES(?,?,?,?,?)",[v or None for v in r.values()])
        db.execute("CREATE TABLE finishes(seconds INTEGER,part_id INTEGER,packed_s INTEGER,width_um INTEGER,fit_um INTEGER,PRIMARY KEY(seconds,part_id)) STRICT")
        for move in [0,5,10,15]:
            rows=records(tmp/f'finish-{move}.csv')
            require(len(rows)==db.execute("SELECT packed FROM moves WHERE seed=42 AND seconds=?",(move,)).fetchone()[0],'race timestamps')
            db.executemany("INSERT INTO finishes VALUES(?,?,?,?,?)",[[move,*r.values()] for r in rows])
        db.execute('CREATE TABLE proposed(part_id INTEGER PRIMARY KEY,packed_s INTEGER,width_um INTEGER,fit_um INTEGER) STRICT')
        db.executemany("INSERT INTO proposed VALUES(?,?,?,?)",[list(r.values()) for r in records(tmp/'proposed-next-350.csv')])
        require(db.execute('SELECT COUNT(*) FROM proposed WHERE packed_s<=27000 AND width_um BETWEEN 49900 AND 50100 AND fit_um BETWEEN 80 AND 160').fetchone()==(350,),'capacity result')
        db.execute("CREATE TABLE history AS SELECT * FROM station_report WHERE 0")
        with closing(duckdb.connect(':memory:')) as dd:
            pq=str(ROOT/'evidence/part-6/station-history.parquet')
            parquet_rows=dd.execute(history.READ_ROWS.format('read_parquet(?)'),[pq]).fetchall()
            groups=dd.execute(history.ROLLUP.format('read_parquet(?)'),[pq]).fetchall()
        db.executemany('INSERT INTO history VALUES(?,?,?,?,?,?,?,?)',parquet_rows)
        rollup=history.ROLLUP.format('history')
        require(len(parquet_rows)==600 and db.execute(rollup).fetchall()==groups,'DuckDB check')
        require([list(map(str,g)) for g in groups]==[list(r.values())[1:] for r in records(ROOT/'evidence/part-6/station-totals.csv') if r['dataset']=='history'],'historical rollup')
        db.commit()
        dump='\n'.join(db.iterdump())
    with closing(sqlite3.connect(':memory:')) as db:
        # The dump includes table creation in lexical order. Validate FK relationships after loading.
        db.executescript(dump)
        require(not db.execute("PRAGMA foreign_key_check").fetchall(),'load integrity')
    return dict(sql=dump,history=groups,rollup=rollup,report=report.LIVE.replace('pilot.',''),
                erd=base64.b64encode((ROOT/'docs/media/module-02-erd.png').read_bytes()).decode(),
                timing=records(ROOT/'evidence/part-6/comparison.csv')[-1],
                version=duckdb.__version__)

def inline_fonts():
    css=''
    for f in (ROOT/'vendor').glob('*.woff2'):
        name,weight=f.name.split('-latin-')
        css+='@font-face{font-family:"'+name+'";font-weight:'+weight[:3]+';src:url(data:font/woff2;base64,'+base64.b64encode(f.read_bytes()).decode()+') format("woff2")}\n'
    return css

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        data=build(Path(d))
    page=read('web/shell.html').replace('@@CSS@@',inline_fonts()+read('web/design.css'))
    page=page.replace('@@ENGINE@@',read('vendor/sql-wasm-inline.js')).replace('@@DATA@@',json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')).replace('@@APP@@',read('web/app.js'))
    dest=ROOT.parent/'evidence'/'Full demo.html'
    dest.write_text(page,encoding='utf8')
    print('Wrote',dest)
