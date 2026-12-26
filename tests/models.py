"""A studio picture of the models. Usage: models.py <people|cars|machines|bosses|tools> [top]"""
import sys, time
from kit import page
w = sys.argv[1]; top = len(sys.argv) > 2
JS = """async([w,top])=>{const T=await import('/node_modules/.vite/deps/three.js').catch(()=>null);const M=await import('/src/world/models.ts');const S=await import('/src/world/sky.ts');const G=__nc.g;G.frame=()=>{};document.querySelectorAll('body>*').forEach(e=>e.style.display='none');
const old=G.scene;const s=new (old.constructor)();const cv=G.ren.domElement;cv.style.display='block';const cam=G.cam;s.background=G.scene.background.clone().set('#39406a');s.environment=S.nightEnv(G.ren);s.environmentIntensity=.55;const h=G.hemi.clone(),d=G.sun.clone();d.position.set(-6,14,9);d.target.position.set(0,0,0);s.add(h,d,d.target);d.castShadow=true;const sc=d.shadow.camera;sc.left=sc.bottom=-14;sc.right=sc.top=14;sc.near=1;sc.far=40;sc.updateProjectionMatrix();d.shadow.mapSize.set(2048,2048);
const fl=G.marker.clone();const PG=M.plane;fl.geometry=PG;fl.material=Object.assign(M.cloth.clone(),{vertexColors:false});fl.material.color.set('#5a6080');fl.scale.set(80,1,80);fl.position.set(0,0,0);fl.visible=true;fl.receiveShadow=true;s.add(fl);let dist=9,look=[0,.9,0];
const put=(o,x,z,a)=>{o.position.set(x,o.position.y,z);o.rotation.y=-a;s.add(o);return o};
if(w==='people'){const L=[M.hero(0),M.hero(1),...['yona','shiraz','amit','levia','rami','smith'].map(k=>M.person(M.CAST[k]))];L.forEach((p,i)=>{put(p,(i-3.5)*1.25,1.2,1.2);M.walkPose(p,i*1.1,i<2?.9:.15,i<2?1:0);if(i<2)M.hold(p,i?'burst':'signal')});for(let i=0;i<8;i++){const p=put(M.passer(),(i-3.5)*1.25,-1.2,1.3);M.walkPose(p,i,.7)}dist=6.2;}
if(w==='bots'){['bot','cop','heavy'].forEach((k,i)=>{const p=put(M.robot(k),(i-1)*2,0,1.2);M.walkPose(p,i,.5,1)});dist=4.5;look=[0,1.2,0]}
if(w==='tools'){Object.keys(M.ARM_COL).forEach((k,i)=>{const t=M.tool(k);t.rotation.set(0,0,0);const g=new (M.hero(0).constructor)();g.add(t);put(g,(i%3-1)*1.3,i<3?-.5:.6,.5).position.y=.4});dist=2.6;look=[0,.3,0]}
if(w==='cars'){Object.keys(M.CARS).forEach((k,i)=>{const c=put(M.carModel(k,M.PAINTS[i%8]),((i%4)-1.5)*6.4,(Math.floor(i/4)-1)*4.6,.5);c.beams.visible=false;if(M.CARS[k].two)M.seat(c,'hero',0,k)});dist=14;look=[0,0,0]}
if(w==='fleet'){['bus','fire','ambulance','unit','jeep','apc','monster','ghost'].forEach((k,i)=>{const c=put(M.carModel(k,M.PAINTS[(i*3+1)%8]),((i%4)-1.5)*8.4,i<4?-3:4,.75);c.beams.visible=false});dist=16;look=[0,0,0]}
if(w==='sea'){['speed','jet','fisher','patrol','hover','heli','mheli','cruiser','dirt','light'].forEach((k,i)=>{const c=put(M.carModel(k,M.PAINTS[(i*3+1)%8]),((i%5)-2)*7.6,i<5?-4:5,.7);c.beams.visible=false;if(M.CARS[k].two)M.seat(c,'hero',0,k)});dist=17;look=[0,0,0]}
if(w==='car1'){['compact','taxi','sport','scooter','bike','bus'].forEach((k,i)=>{const c=put(M.carModel(k,M.PAINTS[i]),(i%3-1)*5.2,i<3?-1.5:2.6,.6);c.beams.visible=false;c.wheels.set(1.1,.4);if(M.CARS[k].two)M.seat(c,'other',0,k)});dist=8;look=[0,.3,0]}
if(w==='face'){['yona','shiraz','amit','levia'].map(k=>M.person(M.CAST[k],1.15,true)).concat([M.hero(0)]).forEach((p,i)=>{put(p,(i-2)*.9,0,1.3);M.walkPose(p,0,0)});dist=2.4;look=[0,1.5,0]}
if(w==='machines'){['noise','spit','loop','flap','tank','thief','heli'].forEach((k,i)=>{const c=M.drone(k);c.position.y=1.9;put(c,((i%4)-1.5)*4.4,i<4?-2.4:2.6,.9)});dist=9.5;look=[0,1,0]}
if(w==='bosses'){[1,2,3,4,5].forEach((n,i)=>{const c=M.bossModel(n);c.position.y=3;put(c,(i%3-1)*17-(i>2?-8:0),i<3?-7:9,.8);c.getObjectByName('shield').visible=n===5});dist=30;look=[0,2,0]}
cam.fov=46;cam.updateProjectionMatrix();cam.position.set(look[0],look[1]+dist*(top?1.15:.55),look[2]+dist*(top?.45:.95));cam.lookAt(...look);G.ren.setPixelRatio(1);G.ren.setSize(1280,720,false);G.ren.render(s,cam);const u=cv.toDataURL('image/png');return u+'|'+JSON.stringify(G.ren.info.render)}"""
with page('?q=1&m=0') as g:
    r = g.evaluate(JS, [w, top]); u, info = r.split('|')
    import base64; open(f'../tmp/m_{w}{"_top" if top else ""}.png', 'wb').write(base64.b64decode(u.split(',')[1])); print(w, info, g.errors[:3])
