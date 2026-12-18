"""Puts the game's pieces into Omarchy's game template -> games/braap/, and Game Vibes on this computer.
`scratch` as argument also writes ~/Games/vibes/braap/scratch.html, a test copy with a robot rider."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from padkit import add_pad, save
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'; OUT = os.path.expanduser('~/Games/vibes/braap/')
t = open('/usr/share/omarchy/default/agents/skills/omarchy-make-game/template.html').read()
js = open(HERE + 'game.js').read()
for part in ['ride', 'tags', 'kit', 'lands', 'bike', 'speed', 'sound']: assert js.count(f'// @{part}.js\n') == 1; js = js.replace(f'// @{part}.js\n', open(HERE + part + '.js').read())
def sub(a, b):
    global t
    assert t.count(a) >= 1, a
    t = t.replace(a, b, 1)
def between(a, b, new):
    global t
    i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
between('// THE GAME — replace this whole', '// THE FRAME, PART TWO', js)
sub('<title>Dodge</title>', '<title>Braap</title>')
sub('Dodge the falling blocks for as long as you can', 'Dirt bikes on twelve tracks: jump, flip and reach the next fuel gate')
sub("const NAME = 'dodge'", "const NAME = 'braap'")
sub("const BEST_IS = 'higher';", "let BEST_IS = 'lower';   ")
sub("const formatScore = value", "let formatScore = value")
sub("down: ['ArrowDown', 'KeyS'],", "down: ['ArrowDown', 'KeyS'], brake: ['ArrowDown', 'KeyS', 'ShiftLeft'],")
sub("  renderer.render(scene, camera);\n  camera.position.x -= shakeX", "  renderScene();\n  camera.position.x -= shakeX")
sub("new THREE.WebGLRenderer({ antialias: true })", "new THREE.WebGLRenderer({ antialias: PALETTE.mode === 'light', powerPreference: 'high-performance' })")
sub("new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200)", "new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.4, 700)")
between('  #hud { position', '</style>', open(HERE + 'style.css').read())
between('<div id="hud">', '<div id="paused"', open(HERE + 'screens.html').read())
between('<div id="over"', '<div id="help"', '''<div id="over" class="screen"><div>
  <h1 id="over-title">FINISH</h1>
  <p id="over-best" class="key"></p>
  <div class="gap"></div>
  <p id="over-detail"></p>
  <p id="over-next" data-pad="{A} to ride on · stick for another track"></p>
</div></div>

''')
sub('<tr><td class="key">← → / A D</td><td>Move</td></tr>', '<tr><td class="key">← → / A D</td><td>Lean. In the air: hold ← for a backflip, → for a frontflip</td></tr>\n    <tr><td class="key">Space</td><td>Gas (or ↑)</td></tr>\n    <tr><td class="key">↓</td><td>Brake</td></tr>')
sub('<tr><td class="key">Space</td><td>Start, play again</td></tr>', '<tr><td class="key">Fuel</td><td>Every gate fills you up. Flips and passing riders give a little extra</td></tr>')
t = add_pad(t)
sub("playing: { action: [0, 1, 2, 3, 4, 5, 6, 7], pause: [9], mute: [8] }", "playing: { action: [0, 2, 3, 5, 7], brake: [1, 4, 6], pause: [9], mute: [8] }")
PREVIEW = os.environ.get('BRAAP_PREVIEW')                             # a folder for a test copy only
if not PREVIEW: save('braap', t)
if PREVIEW or 'scratch' in sys.argv:
    sub("build();\nif (typeof resized", open(HERE + 'bot.js').read() + "\nbuild();\nif (typeof resized")
    open((PREVIEW + '/' if PREVIEW else OUT) + 'scratch.html', 'w').write(t)
