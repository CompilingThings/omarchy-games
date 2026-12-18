"""Plays a game page with a pretend controller and checks every screen.  python3 pad_test.py avalanche"""
import os, subprocess, sys
name = sys.argv[1]; d = os.path.expanduser(f'~/Games/vibes/{name}/'); t = open(d + 'index.html').read()
MOCK = """<script>(() => {
  const g = { id: 'DualSense (Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', axes: [0.05, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: (_, o) => { buzzes.push(o.strongMagnitude); return Promise.resolve(); } } };
  const buzzes = []; let on = true; navigator.getGamepads = () => on ? [g, null] : [null]; document.hasFocus = () => true;
  const frames = async n => { while (n-- > 0) await new Promise(r => requestAnimationFrame(r)); }, wait = async ms => { await new Promise(r => setTimeout(r, ms)); await frames(3); }, st = () => document.body.dataset.state;
  const tap = async i => { g.buttons[i] = { pressed: true, value: 1 }; await frames(3); g.buttons[i] = { pressed: false, value: 0 }; await frames(3); };
  let bad = 0; const is = (what, got, want) => { const ok = String(got) === String(want); if (!ok) bad++; console.error((ok ? 'ok   ' : 'FAIL ') + what + ': ' + got + (ok ? '' : ' (wanted ' + want + ')')); };
  const text = () => [...document.querySelectorAll('#title p')].at(-1).textContent;
  addEventListener('load', async () => {
    await wait(1200); is('starts on', st(), 'title');
    await tap(3); is('triangle opens', st(), 'help'); is('help names the button', document.querySelectorAll('#help .key')[1].textContent, '✕');
    await tap(0); is('any button closes help', st(), 'title'); is('title hint', /✕/.test(text()), true);
    await tap(0); is('cross starts', st(), 'playing');
    g.axes[0] = 0.6; await wait(500); const half = window.PADX(); g.axes[0] = -1; await wait(300); is('stick half right, then full left', (half > 0.2 && half < 0.8) + ' ' + window.PADX(), 'true -1'); g.axes[0] = 0.05; await wait(100); is('small wobble ignored', Math.abs(window.PADX()), 0);
    await tap(9); is('options pauses', st(), 'paused'); await tap(9); is('options resumes', st(), 'playing');
    await tap(9); await tap(0); is('cross resumes', st(), 'playing');
    window.SHAKE(0.6); await wait(200); is('never vibrates', buzzes.length, 0);
    on = false; dispatchEvent(new Event('gamepaddisconnected')); await wait(200); is('unplugged pauses', st(), 'paused'); is('hints back to keys', /Space/.test(text()), true);
    console.error(bad ? bad + ' FAILED' : 'ALL OK');
  });
})();</script>"""
t = t.replace('<script type="module">', MOCK + '\n<script type="module">', 1).replace('// The loop: keys', 'window.PADX = () => +steering().toFixed(2); window.SHAKE = v => { shake = v; };\n// The loop: keys', 1)
f = d + 'padtest.html'; open(f, 'w').write(t)
try: print(name, subprocess.run(['omarchy', 'agent', 'look', 'page', f, '--after', '14000', '--size', '640x360', '--out', f'/tmp/padtest-{name}.png'], capture_output=True, text=True, timeout=45).stdout)
finally: os.remove(f); os.path.exists(f'/tmp/padtest-{name}.png') and os.remove(f'/tmp/padtest-{name}.png')
