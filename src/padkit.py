"""Shared by every game's make.py: controller support (pad.js), and saving the finished page."""
import os, shutil
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIBES = os.path.expanduser('~/Games/vibes/')
def save(name, t):
    """Writes games/<name>/index.html, and puts the game in Game Vibes on this computer."""
    out = f'{REPO}/games/{name}/'; os.makedirs(out, exist_ok=True)
    open(out + 'index.html', 'w').write(t)
    shutil.copytree(out, VIBES + name, dirs_exist_ok=True)
def add_pad(t):
    js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pad.js')).read()
    for a, b in [("// The loop: keys", js + "// The loop: keys"),
                 ("  if (wasPressed('mute')) { _muted", "  pollPad();\n  if (wasPressed('mute')) { _muted"),
                 ('<p class="dim">Press any key to close</p>', '<p class="dim" data-pad="Press any button to close">Press any key to close</p>')]:
        assert t.count(a) == 1, a
        t = t.replace(a, b)
    return t
