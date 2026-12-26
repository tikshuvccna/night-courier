"""Looks for overlapping or cut screen parts at one size. Usage: layout.py <w> <h>"""
import sys, time
from kit import page, shot
w, h = int(sys.argv[1]), int(sys.argv[2]); T = w < 1000
CHK = """()=>{const ids=['mini','task','stats','panel','clock','boss','holdbar','prompt','bMenu','bNet','zoom','gear','stick','pads','toast','say'];const R={};for(const i of ids){const e=document.getElementById(i);if(!e||e.classList.contains('hide'))continue;const c=getComputedStyle(e);if(c.display==='none'||c.opacity==='0')continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;if(i==='toast'&&!e.children.length)continue;R[i]=r;}
const o=[],k=Object.keys(R);for(const a of k){const r=R[a];if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)o.push(a+' off screen');for(const b of k)if(a<b){const q=R[b],x=Math.min(r.right,q.right)-Math.max(r.left,q.left),y=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(x>2&&y>2&&!(a==='say'||b==='say')&&!(a==='task'&&b==='toast'))o.push(a+' x '+b+' '+Math.round(x)+'x'+Math.round(y));}}return o;}"""
SCR = """()=>{const s=document.querySelector('#screen');const o=[];for(const e of s.querySelectorAll('button,h1,h2,b,input,.gsign')){const r=e.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>innerWidth+1))o.push(e.className+' '+e.textContent.slice(0,20));}const b=s.querySelector('.board');if(b&&b.scrollWidth>b.clientWidth+2)o.push('board wide');return o;}"""
def rep(g, n, js=CHK):
    o = g.evaluate(js); shot(g, f'p{w}_{n}')
    if o: print(f'{w}x{h}', n, o)
with page('?m=24&cheat&play&q=0', (w, h), T) as g:
    if T: g.evaluate("document.body.classList.add('touch');__nc.input.touch=true")
    g.evaluate("__nc.g.wanted=2;__nc.save.coins=1234;window.B=__nc.g;B.wardens=()=>{};delete __nc.save.lessons.l40;B.mates.on=true;B.mates.room='4821';B.mates.id='test'"); time.sleep(3.2)
    Q = "import('/src/game/roadq.ts').then(r=>{const u=__nc.ui;u.task('סעו אל העמוד הנכון','2/4');u.panel(r.roadQ('%s',2,%d),'%s');u.prompt('לנהוג: משאית');u.toast('נכון! במחסום A השורה הראשונה שמתאימה היא מספר 2, והיא permit.','good');__nc.g.timer=44;__nc.g.hurt=()=>{};})"
    g.evaluate(Q % ('acl', 4, '')); time.sleep(.5); rep(g, 'acl')
    g.evaluate("__nc.g.timer=-1"); g.evaluate(Q % ('lpm', 4, 'הגיעו לצומת ובחרו יציאה')); time.sleep(.4); rep(g, 'lpm')
    g.evaluate("__nc.g.timer=-1;__nc.g.boss={name:'המלך המזויף',shield:true,hp:300,max:600,pylons:[],done:true,step(){},end(){}}"); time.sleep(.3); rep(g, 'boss')
    g.evaluate("__nc.g.boss=null;__nc.ui.panel(null);__nc.g.hold=.5"); time.sleep(.3); rep(g, 'hold')
    g.evaluate("__nc.g.hold=-1;void __nc.ui.say([['zero','כל דבר בלי נתיב, שייך לי. ואין לכם נתיב.'],['tamar','מי זה היה?!']])"); time.sleep(.4); rep(g, 'say'); g.evaluate("document.getElementById('say').click();document.getElementById('say').click()")
    for n, js in [('title', "__nc.ui.title()"), ('shop', "__nc.g.running=true;__nc.ui.workshop('up')"), ('cars', "__nc.ui.workshop('car')"), ('map', "__nc.ui.map()"), ('set', "__nc.ui.mapOpen=false;__nc.ui.settings()"), ('friends', "__nc.ui.friends()"), ('lobby', "__nc.g.mates.on=false;__nc.ui.friends()"), ('help', "__nc.ui.help()"), ('pause', "__nc.ui.pause()"), ('end', "__nc.ui.ending()")]:
        g.evaluate(js); time.sleep(.45); rep(g, n, SCR)
    print(f'{w}x{h} done errors', g.errors[:3])
