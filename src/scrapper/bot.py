import os
p=os.path.expanduser('~/Games/vibes/scrapper/');t=open(p+'index.html').read()
t=t.replace("const isHeld = action =>","window.__bot=null; const isHeld = action => window.__bot ? window.__bot(action) :",1)
t=t.replace("build();\nif (typeof resized","""window.G={get s(){return{wave,score,kills,parts:ship.parts.size,biggest:biggest.length,state,x:ship.x,lowest:form.lowest,quality,boss:boss&&boss.hp,aliens:aliens.length}},set(f){f()},
 run(sec){_inStep=true;for(let i=0;i<sec*120&&state==='playing';i++){update(STEP);}_inStep=false;},start(){startRound()},seed(n){_seed=n},
 jump(n,k){wave=n-1;aliens=[];boss=null;waveWait=.1;const T=['gun','laser','rocket','shield','gun'];for(let i=0;i<k;i++){const o=[...openCells().values()].sort((a,b)=>a[0]*a[0]+3*a[1]*a[1]-b[0]*b[0]-3*b[1]*b[1])[0];ship.parts.set(o+'',{c:o[0],r:o[1],type:T[i%5],hp:T[i%5]==='shield'?3:1,wait:random(),anim:0,flash:0});}keepBiggest();},
 player(skill){let target=0,next=0,n=0;window.__bot=a=>{if(a==='action')return true;if(a==='right'){n++;if(n%Math.round(120*skill.react)===1){
   let best=-1e9;for(let x=-17;x<=17;x+=.8){let v=-Math.abs(x-ship.x)*.12;for(const b of bombs){const t=(SHIP_Z-b.z)/b.vz;if(t>-.15&&t<1.1){const bx=b.x+b.vx*t;for(const p of [{c:0},...ship.parts.values()])if(Math.abs(x+p.c*CELL-bx)<1)v-=p.c===0?3:1.2;}}
   for(const f of falling)if(f.z>-4)v+=Math.max(0,3-Math.abs(f.x-x)*.5);let al=0;for(const q of aliens)if(Math.abs(q.x-x)<1.5+ship.parts.size*.1)al=1.2;v+=al;if(boss)v+=2-Math.abs(boss.x-x)*.2;if(v>best){best=v;target=x;}}}
   return target-ship.x>.35}return ship.x-target>.35}}};
build();\nif (typeof resized""",1)
open(p+'scratch.html','w').write(t)
t=open(p+'scratch.html').read()
t=t.replace("renderer.setAnimationLoop(frame);","""renderer.setAnimationLoop(()=>{frame();for(const p of [...Object.values(pools),...Object.values(glow),...wreckPools])for(const a of [p.mesh.instanceColor,p.mesh.instanceMatrix])if(a)for(let i=0;i<p.mesh.count*a.itemSize;i++)if(!Number.isFinite(a.array[i])){console.error('NaN',Object.keys(glow).find(k=>glow[k]===p)??Object.keys(pools).find(k=>pools[k]===p));break}});
const demo=launchParam('demo');
if(demo)setTimeout(()=>{const go={
 fight(){G.seed(5);G.start();G.jump(4,14);G.player({react:.3})},
 big(){G.seed(6);G.start();G.jump(8,34);G.player({react:.3})},
 boss(){G.seed(9);G.start();G.jump(5,24);G.player({react:.3})},
 bossdie(){G.seed(3);G.start();G.jump(5,24);G.player({react:.3});G.run(3);let n=0;while(G.s.boss>0&&n<400&&G.s.state==='playing'){G.run(.25);n++}},
 over(){G.seed(3);G.start();G.jump(9,27);window.__bot=a=>a==='action';let n=0;while(G.s.state==='playing'&&n<900){G.run(.2);n++}},
}[demo];go()},300);""",1)
open(p+'scratch.html','w').write(t)
t=open(p+'scratch.html').read()
t=t.replace("const demo=launchParam('demo');","const demo=launchParam('demo');{let n=0,l=performance.now();const f=()=>{n++;const w=performance.now();if(w-l>2000){document.title='FPS '+(n*1000/(w-l)).toFixed(1)+' q'+quality.toFixed(2)+' '+innerWidth+'x'+innerHeight+'@'+devicePixelRatio+' parts '+G.s.parts+' aliens '+G.s.aliens+' '+G.s.state;n=0;l=w}requestAnimationFrame(f)};f()}",1)
open(p+'scratch.html','w').write(t)
