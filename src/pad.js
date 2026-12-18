// --- CONTROLLER ------------------------------------------------------------------------
// Shared by all the games. Buttons become extra "keys", so every screen works with them; the stick gives a
// smooth steering(). The hints on screen follow whatever was touched last: keyboard or controller.
for (const action in ACTIONS) ACTIONS[action].push('Pad:' + action);
const pad = { x: 0, down: new Set(), used: false, names: null, now: null };
const PAD_NAMES = { xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', L1: 'LB', R1: 'RB', L2: 'LT', R2: 'RT', start: 'Menu', select: 'View' }, sony: { A: '✕', B: '○', X: '□', Y: '△', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2', start: 'Options', select: 'Share' }, nintendo: { A: 'B', B: 'A', X: 'Y', Y: 'X', L1: 'L', R1: 'R', L2: 'ZL', R2: 'ZR', start: '+', select: '−' } };
const PAD_MAP = {   // what each button means on each screen. 0-3 bottom, right, left, top; 4-7 shoulders; 8 select, 9 start
  playing: { action: [0, 1, 2, 3, 4, 5, 6, 7], pause: [9], mute: [8] },
  paused: { pause: [0, 9], leave: [1], mute: [8] },
  help: { action: [0, 1, 2, 3, 8, 9] },
  menu: { action: [0, 2, 9], pause: [1], help: [3], mute: [8] },
};
const steering = () => pad.x || (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0);
const trigger = i => Math.min(1, Math.max(0, (pad.now?.buttons[i]?.value ?? 0) - 0.06) / 0.84);   // 6 left, 7 right: how far it is pulled, 0..1
function pollPad() {
  for (const code of [..._held]) if (code.startsWith('Pad:')) _held.delete(code);
  pad.x = 0;
  const all = document.hasFocus() ? [...(navigator.getGamepads?.() ?? [])].filter(g => g?.connected) : [];
  // With several connected, the one being touched counts.
  const g = all.find(g => g.buttons.some(b => b.pressed) || Math.abs(g.axes[0] ?? 0) > 0.4) ?? all.find(g => g.index === pad.now?.index) ?? all[0];
  pad.now = g ?? null;
  if (!g) { pad.down.clear(); return; }
  const down = new Set(g.buttons.flatMap((b, i) => b.pressed || b.value > 0.4 ? [i] : [])), fresh = [...down].filter(i => !pad.down.has(i));
  pad.down = down;
  const raw = g.axes[0] ?? 0, push = Math.max(0, Math.abs(raw) - 0.16) / 0.8;
  pad.x = Math.sign(raw) * Math.min(1, push) ** 1.3;
  const map = { ...(PAD_MAP[state] ?? PAD_MAP.menu), up: [12], down: [13], left: [14], right: [15] };
  for (const action in map) for (const i of map[action]) {
    if (down.has(i)) _held.add('Pad:' + action);
    if (fresh.includes(i)) { _pressed.add('Pad:' + action); _stepPressed.add('Pad:' + action); }
  }
  if (fresh.length) _unlockSound();
  if (fresh.length || Math.abs(raw) > 0.4) padHints(/054c|sony|dualsense|dualshock|playstation/i.test(g.id) ? PAD_NAMES.sony : /057e|nintendo|joy-con/i.test(g.id) ? PAD_NAMES.nintendo : PAD_NAMES.xbox);
}
// names: the labels on this controller, or null for the keyboard.
function padHints(names) {
  if (pad.names === names) return;
  pad.names = names; pad.used = !!names;
  const swap = names && { 'Space': names.A, 'Esc': names.start, 'Esc / P': names.start, 'Q': names.B, 'M': names.select, '?': names.Y, '← → / A D': 'Stick / D-pad', 'R': names.Y };
  for (const el of document.querySelectorAll('[data-pad]')) { el._keys ??= el.innerHTML; el.innerHTML = names ? el.dataset.pad.replace(/\{(\w+)\}/g, (_, k) => `<span class="key">${names[k]}</span>`) : el._keys; }
  for (const el of document.querySelectorAll('.screen .key')) { if (el.children.length || el.closest('[data-pad]')) continue; if (el._key === undefined) el._key = el.textContent; if (!names) el.textContent = el._key; else if (swap[el._key]) el.textContent = swap[el._key]; }
}
const buttonWords = text => pad.names ? text.replace(/SPACE/g, pad.names.A) : text;
addEventListener('keydown', () => padHints(null));
addEventListener('gamepaddisconnected', () => { if (pad.used && state === 'playing') show('paused'); padHints(null); });

