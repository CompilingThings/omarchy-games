"""Puts the game's pieces into Omarchy's game template -> games/redline/, and Game Vibes on this computer.
`scratch` as argument also writes ~/Games/vibes/redline/scratch.html, a test copy with a robot driver."""
import base64, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from padkit import add_pad, save
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'; OUT = os.path.expanduser('~/Games/vibes/redline/')
t = open('/usr/share/omarchy/default/agents/skills/omarchy-make-game/template.html').read()
js = open(HERE + 'game.js').read()
for part in ['drive', 'kit', 'cars', 'props', 'trees', 'signs', 'bridges', 'pit', 'speed', 'sound']: assert js.count(f'// @{part}.js\n') == 1, part; js = js.replace(f'// @{part}.js\n', open(HERE + part + '.js').read() + '\n')
js = re.sub(r' *// BAND.*?// END BAND\n', '', js, flags=re.S)
if 'SONG_OGG' in js: js = js.replace('SONG_OGG', "'" + base64.b64encode(open(HERE + 'song.ogg', 'rb').read()).decode() + "'")   # our own song, recorded by song.py
def sub(a, b):
    global t
    assert t.count(a) >= 1, a
    t = t.replace(a, b, 1)
def between(a, b, new):
    global t
    i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
logo = open(os.path.expanduser('~/cyberdeck/labzero-site/brand/labzero-logo/svg/labzero-lockup-on-dark.svg')).read(); logo = re.sub(r'<\?xml.*?\?>|<!--.*?-->', '', logo, flags=re.S).strip()
between('// THE GAME — replace this whole', '// THE FRAME, PART TWO', js)
sub('<title>Dodge</title>', '<title>Redline</title>')
sub('Dodge the falling blocks for as long as you can', 'A 24-hour race in five minutes: day, night, rain and pit stops')
sub("const NAME = 'dodge'", "const NAME = 'redline'")
sub("const BEST_IS = 'higher';", "let BEST_IS = 'lower';   ")
sub("const formatScore = value", "let formatScore = value")
sub("down: ['ArrowDown', 'KeyS'],", "down: ['ArrowDown', 'KeyS'], brake: ['ArrowDown', 'KeyS', 'ShiftLeft'], view: ['KeyC'], guide: ['KeyL'], coach: ['KeyH'],")
sub("  renderer.render(scene, camera);\n  camera.position.x -= shakeX", "  renderScene();\n  camera.position.x -= shakeX")
sub("new THREE.WebGLRenderer({ antialias: true })", "new THREE.WebGLRenderer({ antialias: PALETTE.mode === 'light', powerPreference: 'high-performance' })")
sub("new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200)", "new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.35, 1600)")
between('  #hud { position', '</style>', open(HERE + 'style.css').read())
between('<div id="hud">', '<div id="paused"', open(HERE + 'screens.html').read().replace('LABZERO_LOGO', logo))
between('<div id="over"', '<div id="help"', '''<div id="over" class="screen"><div>
  <h1 id="over-title">FINISH</h1>
  <p id="over-best" class="key"></p>
  <div class="gap"></div>
  <p id="over-detail"></p>
  <p id="over-next" data-pad="{A} to race on · stick for another track"></p>
</div></div>

''')
sub('<tr><td class="key">← → / A D</td><td>Move</td></tr>', '<tr><td class="key">← → / A D</td><td>Steer</td></tr>\n    <tr><td class="key" data-pad="{R2}">Space / ↑</td><td>Gas</td></tr>\n    <tr><td class="key" data-pad="{L2}">↓</td><td>Brake</td></tr>\n    <tr><td class="key" data-pad="{Y}">C</td><td>Change the camera</td></tr>\n    <tr><td class="key" data-pad="{X}">L</td><td>Show or hide the racing line</td></tr>\n    <tr><td class="key" data-pad="{L1}">H</td><td>Driving help on or off: it brakes if you come too fast and keeps you on the road</td></tr>')
sub('<tr><td class="key">Space</td><td>Start, play again</td></tr>', '<tr><td class="key">Pit stop</td><td>Keep right before the bridge. The team drives in, fills up and changes the tyres</td></tr>\n    <tr><td class="key">Slipstream</td><td>Drive close behind a car to go faster</td></tr>')
t = add_pad(t)
sub("playing: { action: [0, 1, 2, 3, 4, 5, 6, 7], pause: [9], mute: [8] }", "playing: { action: [0], brake: [1], guide: [2], view: [3], coach: [4], pause: [9], mute: [8] }")
PREVIEW = os.environ.get('DD_PREVIEW')                                # a folder for a test copy only
if not PREVIEW: save('redline', t)
if PREVIEW or 'scratch' in sys.argv:
    sub("build();\nif (typeof resized", open(HERE + 'bot.js').read() + "\nbuild();\nif (typeof resized")
    open((PREVIEW + '/' if PREVIEW else OUT) + 'scratch.html', 'w').write(t)
