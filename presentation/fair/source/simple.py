from pathlib import Path
w=Path(__file__).resolve().parent
out=w.parent
out.mkdir(exist_ok=True)
def read(path):
    return (w/path).read_text(encoding='utf-8-sig')
original=read('../evidence/Full demo.html')
js=read('web/app.js')
def section(start,end):
    a=js.index(start)
    return js[a:js.index(end,a)]
engine=original[original.index('<script>'):original.index(';</script><script>',original.index('<script>const bundle='))+10]
base=original[:original.index('<button class="nav"')].replace('· Live','· Pitch').replace('</style>',read('simple.css')+'</style>')
html=base+"""
<button id="database" type="button" aria-pressed="false" aria-controls="space">Database</button>
<button id="evidence" type="button" aria-pressed="false" aria-controls="space">Evidence</button><div class="type" id="counter"></div></header>
<div id="space" role="region" aria-label="Presentation" aria-live="polite"></div>
<footer><span id="module"></span><span id="tool"></span></footer>
</main>"""+engine
# Reuse the team's SQL, validation checks and animation instead of shipping the dashboard controls.
common=section("'use strict';",'const crew=')+'''
let db,queued=null,page=0;
'''+section('const ask=', 'const tag=')+section('const stat=', 'const btn=')+section('const table=', 'const content=')+section('const simulatedReadings=', 'function priorityList')+section('const findCase=', 'function reset')
common+=section('function hold()', 'function startPanel()').replace('render();','').replace('pick=id;render()','')
common+=section('const prepSQL=', 'function proposal()')+section('function rollbackTest()', 'function audit()')
common+=section('function compare()', 'function reports()').replace('compared=true;','').replace('render();','')
common+=section('function trials()', 'function verifyPlan()')+section('function factory(m)', 'function setup()')
floor=section('function mountFactory(chosen)', 'function swapReplay()')
floor=floor.replace("on('showAgain',()=>playSetup(chosen));playSetup(chosen)","playSetup(0)").replace("if(!el.isConnected||(!inline&&!$('drawer').open))","if(!el.isConnected)")
floor='\n'.join(l for l in floor.splitlines() if 'if(!inline)' not in l)
# Stretch the animation timeline without changing the model's station times.
common+=floor.replace("Math.max(0,now-start)", "Math.max(0,(now-start)/1.7)")
common+='\n'+read('evidence.js')
script=common+read('database.js')+'\n'+'\n'+read('simple.js')
assert not any(x in script for x in ['<dialog','alert(','render()'])
html+='<script>'+script+'</script></body></html>'
html='\n'.join(line.rstrip() for line in html.split('\n'))+'\n'
(out/'The 250th Housing.html').write_text(html,encoding='utf-8')
print(len(html))
