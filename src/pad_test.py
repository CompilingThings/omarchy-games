"""Plays a game page with a pretend controller and checks every screen.  python3 pad_test.py avalanche"""
import os, subprocess, sys
name = sys.argv[1]; d = os.path.expanduser(f'~/Games/vibes/{name}/'); t = open(d + 'index.html').read()
MOCK = """<script>(() => {
  const g = { id: 'DualSense (Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', axes: [0.05, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: (_, o) => { buzzes.push(o.strongMagnitude); return Promise.resolve(); } } };
  const buzzes = []; let on = true; navigator.getGamepads = () => on ? [g, null] : [null]; document.hasFocus = () => true;
  const frames = async n => { while (n-- > 0) await new Promise(r => requestAnimationFrame(r)); }, wait = async ms => { await new Promise(r => setTimeout(r, ms)); await frames(3); }, st = () => document.body.dataset.state;
  const tap = async i => { g.buttons[i] = { pressed: true, value: 1 }; await frames(3); g.buttons[i] = { pressed: false, value: 0 }; await frames(3); };
  const lines = []; let bad = 0; const is = (what, got, want) => { const ok = String(got) === String(want); if (!ok) bad++; lines.push((ok ? 'ok   ' : 'FAIL ') + what + ': ' + got + (ok ? '' : ' (wanted ' + want + ')')); };
  const text = () => [...document.querySelectorAll('#title p')].at(-1).textContent;
  addEventListener('load', async () => {
    await wait(1200); is('starts on', st(), 'title');
    await tap(3); is('triangle opens', st(), 'help'); is('help names the button', /✕|R2/.test(document.querySelectorAll('#help .key')[1].textContent), true);
    await tap(0); is('any button closes help', st(), 'title'); is('title hint', /✕/.test(text()), true);
    await tap(0); is('cross starts', st(), 'playing');
    g.axes[0] = 0.6; await wait(500); const half = window.PADX(); g.axes[0] = -1; await wait(300); is('stick half right, then full left', (half > 0.2 && half < 0.8) + ' ' + window.PADX(), 'true -1'); g.axes[0] = 0.05; await wait(100); is('small wobble ignored', Math.abs(window.PADX()), 0);
    if (window.RIDE) {
      const b = g.buttons; b[7] = { pressed: true, value: 0.5 }; await wait(400); is('right trigger half: half gas', window.RIDE().gas, 0.5);
      b[7] = { pressed: true, value: 1 }; await wait(1500); is('right trigger: full gas', window.RIDE().gas, 1); const v = window.RIDE().v; b[7] = { pressed: false, value: 0 }; b[6] = { pressed: true, value: 1 }; await wait(700); is('left trigger brakes', window.RIDE().v < v - 2, true); b[6] = { pressed: false, value: 0 };
      b[7] = { pressed: true, value: 1 }; for (const [i, n] of ['NO-HANDER', 'SUPERMAN', 'NAC-NAC', 'HEEL CLICKER', 'TAILWHIP', 'CLIFFHANGER'].entries()) { window.FLY(); await frames(8); b[i] = { pressed: true, value: 1 }; await frames(12); is('button ' + i, window.RIDE().trick, n); b[i] = { pressed: false, value: 0 }; await frames(3); } b[7] = { pressed: false, value: 0 };
    }
    if (window.DRIVE) {
      const b = g.buttons; b[7] = { pressed: true, value: 0.5 }; await wait(500); is('right trigger half: half gas', window.DRIVE().gas, 0.5); b[7] = { pressed: true, value: 1 }; await wait(1200); is('right trigger: full gas', window.DRIVE().gas, 1); const v = window.DRIVE().v;
      b[7] = { pressed: false, value: 0 }; b[6] = { pressed: true, value: 1 }; await wait(700); is('left trigger brakes', window.DRIVE().v < v - 8, true); b[6] = { pressed: false, value: 0 };
      g.axes[0] = 0.5; await wait(300); const s = window.DRIVE().steer; is('stick half: gentle steering', s > 0.15 && s < 0.8, true); g.axes[0] = 0; const w = window.DRIVE(); await tap(3); is('triangle changes the camera', window.DRIVE().view !== w.view, true); await tap(2); is('square hides the arrows', window.DRIVE().guide !== w.guide, true); await tap(2); await tap(3); await tap(3);
    }
    await tap(9); is('options pauses', st(), 'paused'); await tap(9); is('options resumes', st(), 'playing');
    await tap(9); await tap(0); is('cross resumes', st(), 'playing');
    window.SHAKE(0.6); await wait(200); is('never vibrates', buzzes.length, 0);
    on = false; dispatchEvent(new Event('gamepaddisconnected')); await wait(200); is('unplugged pauses', st(), 'paused'); is('hints back to keys', /Space/.test(text()), true);
    for (let i = 0; i < lines.length; i += 6) console.error(lines.slice(i, i + 6).join(' | ')); console.error(bad ? bad + ' FAILED' : 'ALL OK');
  });
})();</script>"""
t = t.replace('<script type="module">', MOCK + '\n<script type="module">', 1).replace('// The loop: keys', 'window.PADX = () => +steering().toFixed(2); window.SHAKE = v => { shake = v; };\n// The loop: keys', 1)
if name == 'daily-driver': t = t.replace('// The loop: keys', "window.DRIVE = () => ({ gas: +me.gas.toFixed(1), v: me.v, steer: me.steer, view, guide });\n// The loop: keys", 1)
if name == 'braap': t = t.replace('// The loop: keys', "window.RIDE = () => ({ gas: +me.gas.toFixed(1), v: me.vx, trick: TRICKS[me.trick]?.name }); window.FLY = () => { if (S.down > 0) { S.down = 0; comeBack(); } me.trick = -1; me.ext = 0; me.y = track.h(me.x) + 9; me.vy = 4; me.ground = false; me.air = 0.2; me.a = me.w = 0; };\n// The loop: keys", 1)
f = d + 'padtest.html'; open(f, 'w').write(t)
try: print(name, subprocess.run(['omarchy', 'agent', 'look', 'page', f, '--after', '26000' if name == 'braap' else '14000', '--size', '640x360', '--out', f'/tmp/padtest-{name}.png'], capture_output=True, text=True, timeout=55).stdout)
finally: os.remove(f); os.path.exists(f'/tmp/padtest-{name}.png') and os.remove(f'/tmp/padtest-{name}.png')
