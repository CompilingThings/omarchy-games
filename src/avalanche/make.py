"""Puts game.js into Omarchy's game template -> games/avalanche/, and Game Vibes on this computer.
`scratch` as argument also writes ~/Games/vibes/avalanche/scratch.html, a test copy with a robot player."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from padkit import add_pad, save
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.expanduser('~/Games/vibes/avalanche/')
t = open('/usr/share/omarchy/default/agents/skills/omarchy-make-game/template.html').read()
js = open(HERE + '/game.js').read().replace('// @sound.js\n', open(HERE + '/sound.js').read())
def sub(a, b):
    global t
    assert t.count(a) >= 1, a
    t = t.replace(a, b, 1)
def between(a, b, new):
    global t
    i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
between('// THE GAME — replace this whole', '// THE FRAME, PART TWO', js)
sub('<title>Dodge</title>', '<title>Avalanche</title>')
sub('Dodge the falling blocks for as long as you can', 'Outrun a mountain of snow and save the penguins')
sub("const NAME = 'dodge'", "const NAME = 'avalanche'")
sub("  renderer.render(scene, camera);\n  camera.position.x -= shakeX", "  renderScene();\n  camera.position.x -= shakeX")
sub("new THREE.WebGLRenderer({ antialias: true })", "new THREE.WebGLRenderer({ antialias: PALETTE.mode === 'light', powerPreference: 'high-performance' })")
sub("new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200)", "new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 400)")
between('  #hud { position', '</style>', open(HERE + '/style.css').read())
between('<div id="hud">', '<div id="paused"', open(HERE + '/screens.html').read())
between('<div id="over"', '<div id="help"', '''<div id="over" class="screen"><div>
  <h1 id="over-title">BURIED</h1>
  <p id="over-best" class="key"></p>
  <div class="gap"></div>
  <p id="over-detail"></p>
  <p>Press <span class="key">Space</span> to ski again</p>
</div></div>

''')
sub('<tr><td class="key">← → / A D</td><td>Move</td></tr>', '<tr><td class="key">← → / A D</td><td>Steer. Straight down is fastest</td></tr>')
sub('<tr><td class="key">Space</td><td>Start, play again</td></tr>', '<tr><td class="key">Space</td><td>Tap to hop, hold in the air to flip</td></tr>\n    <tr><td class="key">Penguins</td><td>Each one multiplies your points. Bring them to the hut</td></tr>')
t = add_pad(t)
save('avalanche', t)
if 'scratch' in sys.argv:
    sub("const isHeld = action =>", "window.__bot=null; const isHeld = action => window.__bot ? !!window.__bot[action] :")
    sub("const wasPressed = action =>", "const wasPressed = action => (_inStep && window.__bot && action==='action') ? !!window.__bot.tap :")
    sub("build();\nif (typeof resized", open(HERE + '/bot.js').read() + "\nbuild();\nif (typeof resized")
    open(OUT + 'scratch.html', 'w').write(t)
