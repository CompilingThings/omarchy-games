"""Puts game.js into Omarchy's game template -> games/scrapper/, and Game Vibes on this computer"""
import os,re,sys
S=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.dirname(S))
from padkit import add_pad, save
t=open('/usr/share/omarchy/default/agents/skills/omarchy-make-game/template.html').read()
js=open(S+'/game.js').read()
def sub(a,b,n=1):
    global t
    assert t.count(a)>=1,a
    t=t.replace(a,b,n)
i=t.index("// THE GAME — replace this whole"); j=t.index("// THE FRAME, PART TWO")
t=t[:i]+js+t[j:]
sub('<title>Dodge</title>','<title>Scrapper</title>')
sub('Dodge the falling blocks for as long as you can','Shoot the aliens, catch the wreckage, build a monster ship')
sub("const NAME = 'dodge'","const NAME = 'scrapper'")
sub("  renderer.render(scene, camera);\n  camera.position.x -= shakeX","  renderScene();\n  camera.position.x -= shakeX")
sub("new THREE.WebGLRenderer({ antialias: true })","new THREE.WebGLRenderer({ antialias: PALETTE.mode === 'light', powerPreference: 'high-performance' })")
sub("  #hud { position: fixed; inset: 16px 20px auto 20px; display: flex; justify-content: space-between; font-size: 20px; pointer-events: none; }",
"""  #hud { position: fixed; inset: 18px 26px auto 26px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; font-size: 17px; letter-spacing: 1px; pointer-events: none; text-shadow: 0 0 12px var(--background); }
  #hud { z-index: 2; }
  #hud > :last-child { text-align: right; }
  #score { display: block; font-size: 38px; font-weight: 700; line-height: 1.1; color: var(--foreground); font-variant-numeric: tabular-nums; }
  #combo { color: var(--yellow); font-weight: 700; font-size: 22px; }
  #wave { text-align: center; }
  #partcount { position: fixed; left: 26px; bottom: 18px; font-size: 17px; letter-spacing: 1px; pointer-events: none; text-shadow: 0 0 12px var(--background); }
  #parts { font-size: 30px; font-weight: 700; color: var(--accent); margin-right: 8px; }
  body[data-state="title"] #score, body[data-state="title"] #partcount, body[data-state="over"] #partcount { display: none; }
  #bossbar { display: none; position: fixed; left: 50%; top: 52px; width: 38vw; height: 9px; transform: translateX(-50%); border-radius: 5px; overflow: hidden; background: color-mix(in srgb, var(--foreground) 16%, transparent); }
  #bossfill { height: 100%; width: 100%; border-radius: 5px; background: linear-gradient(90deg, var(--magenta), var(--red)); transition: width .12s; }
  #banner { position: fixed; inset: 36% 0 auto 0; text-align: center; opacity: 0; transform: scale(1.12); transition: opacity .2s, transform .25s; pointer-events: none; text-shadow: 0 0 22px var(--background), 0 0 6px var(--background); }
  #banner.show { opacity: 1; transform: none; }
  #banner b { display: block; font-size: 52px; letter-spacing: 10px; margin-right: -10px; }
  #banner.minor { inset: auto 30px 22px auto; }
  #banner.minor b { display: inline; font-size: 24px; letter-spacing: 4px; margin: 0 12px 0 0; }
  #banner span { font-size: 18px; letter-spacing: 1px; color: var(--accent); }""")
sub("  #help table {","""  #title, #over { background: radial-gradient(ellipse 62% 58% at 50% 50%, transparent 45%, color-mix(in srgb, var(--background) 82%, transparent) 100%); }
  #title > div, #over > div { height: 100vh; box-sizing: border-box; padding: 5vh 20px 5vh; background: none; border: 0; display: flex; flex-direction: column; align-items: center; text-shadow: 0 0 14px var(--background), 0 0 4px var(--background); }
  #title h1, #over h1 { font-size: clamp(56px, 11vh, 120px); line-height: 1; letter-spacing: 18px; margin: 0 -18px 0 0; color: var(--foreground); text-shadow: 0 0 34px color-mix(in srgb, var(--accent) 75%, transparent), 0 4px 0 color-mix(in srgb, var(--accent) 55%, var(--background)); }
  #title .gap, #over .gap { flex: 1; }
  #over > div { animation: rise .7s 1s both; }
  @keyframes rise { from { opacity: 0; } }
  #over-best { font-size: 24px; min-height: 1.2em; }
  #help table {""")
a=t.index('<div id="hud">'); b=t.index('<div id="paused"')
t=t[:a]+'''<div id="hud"><span><span id="score">0</span><span id="combo"></span></span><span id="wave"></span><span class="dim">BEST <span id="best">—</span></span></div>
<div id="bossbar"><div id="bossfill"></div></div>
<div id="partcount"><span id="parts"></span><span class="dim" id="partsof">PARTS</span></div>
<div id="banner"></div>

<div id="title" class="screen show"><div>
  <h1>SCRAPPER</h1>
  <p>Shoot the aliens. Catch the wreckage. Build a monster.</p>
  <div class="gap"></div>
  <p data-pad="Stick to move · hold {A} to shoot"><span class="key">←</span> <span class="key">→</span> or <span class="key">A</span> <span class="key">D</span> to move · hold <span class="key">Space</span> to shoot</p>
  <p data-pad="Press {A} to start · {Y} for all controls">Press <span class="key">Space</span> to start <span class="dim">· ? for all controls</span></p>
</div></div>

'''+t[b:]
a=t.index('<div id="over"'); b=t.index('<div id="help"')
t=t[:a]+'''<div id="over" class="screen"><div>
  <h1 id="over-title">SCRAPPED</h1>
  <p id="over-best" class="key"></p>
  <div class="gap"></div>
  <p id="over-detail"></p>
  <p>Press <span class="key">Space</span> to play again</p>
</div></div>

'''+t[b:]
sub('<tr><td class="key">Space</td><td>Start, play again</td></tr>','<tr><td class="key">Space</td><td>Hold to fire everything</td></tr>\n    <tr><td class="key">Parts</td><td>Touch a falling part to bolt it on</td></tr>')
t=add_pad(t)
save('scrapper',t)
