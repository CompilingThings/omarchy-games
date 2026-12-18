// --- stickers -------------------------------------------------------------------------------------
// The Omarchy logo and icon as shapes, and a way to print them on any body: the picture is laid on from the side (and
// from behind), so it follows every curve. A sheet has three bands: near side, far side, back.
const LOGO = new Path2D('M720 120h-15v15h-14.998v14.999l-60.002.001v15.002l90-.002v.002h.002l-.002 89.998h-15v15h-13v15h-17v-89.998h-45v90l-45-.002v-89.998h-14.998v-30h14.998v-15.002h-14.998v-30.001h14.998v-75h15v-14.997h15v-15.002h105.002zm-90-.001h45v-74.997h-45zM105 30.002h15v14.997h15v180.001h-15v15h-15v15.002h-75v-15.002h-15v-15h-15v-180.001h15v-14.997h15v-15.002h75zm-60 194.998h45v-179.998h-45zM300 15h60v15h15v14.999h15v180.001h-15v15h-15v15h-15l-.004-209.998h-44.994v-.002h-.002v210.002h-45v-210h-44.998v179.997h-.002v30.003h-15v-15.002h-15v-15h-14.998v-180.001h14.998v-14.999h15v-15h60v-15h45zM555 225h-15v15h-15v15h-15v-105.001l-44.998.001v105.002h-45.002v-105.002h-15v-30.001h15v-75h15.002v-14.997h15v-15.002h105zm-89.998-105.001h44.998v-74.997h-44.998zM885 75h-15v15h-15v15h-15v-59.998h-45v179.998h45v-59.998h15v14.997h15v15.001h15v30h-15v15h-15v15.002l-105-.002v-210.001h14.998v-14.997h15.002v-15.002h105zM960 119.999h45v-104.999h15v15h15v14.999h15v75.001h15v15h-15v90h-15v15h-15v15h-15v-105h-45v105.002l-45-.002v-105h-30v-15h15v-15.001h15v-75h15v-14.997h15v-15.002h15zM1125 119.999h45v-104.999h15v15h15v15h15v180h-15v15h-15v15.002l-75-.002v-15h-15v-15h-15v-45.001h15v-14.997-.002h30v60h45v-75h-90v-105.001h15v-14.997h15v-15.002h15z'), ICON = [[0,0,54,2],[0,2,4,10],[25,2,4,2],[50,2,4,22],[8,4,21,2],[38,4,8,2],[8,6,4,6],[42,6,4,14],[0,12,12,2],[0,14,4,10],[8,14,4,6],[8,20,38,2],[25,22,4,2],[0,24,29,2],[34,24,20,2]];
const stamp = (g, what, x, y, w, color, angle = 0, flip = 1) => {     // centre x, y and width, in canvas points
  g.save(); g.translate(x, y); g.scale(flip, 1); g.rotate(angle); g.fillStyle = css(color);
  if (what === 'OMARCHY') { const k = w / 1215; g.scale(k, k); g.translate(-607.5, -142.5); g.fill(LOGO, 'evenodd'); }
  else if (what === 'ICON') { const k = w / 54; g.scale(k, k * 2); g.translate(-27, -13); for (const r of ICON) g.fillRect(r[0] - 0.02, r[1] - 0.02, r[2] + 0.04, r[3] + 0.04); }
  else { g.font = 'italic 900 100px ui-sans-serif, system-ui, sans-serif'; const k = w / g.measureText(what).width; g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(what, 0, 6); }
  g.restore();
};
// rect: [left, bottom, width, height] in metres on the side. back: the same from behind. list: [what, x, y, width, colour, angle, band].
function sheet(rect, back, list, wide = 1024) {
  const tall = Math.round(wide * rect[3] / rect[2]), c = document.createElement('canvas'); c.width = wide; c.height = tall * 3; const g = c.getContext('2d');
  for (const [what, x, y, w, color, angle = 0, band = 'side'] of list) {
    if (band === 'back') stamp(g, what, (x - back[0]) / back[2] * wide, tall * 3 - (y - back[1]) / back[3] * tall, w / back[2] * wide, color, angle);
    else for (const far of [0, 1]) stamp(g, what, (x - rect[0]) / rect[2] * wide, tall * (far + 1) - (y - rect[1]) / rect[3] * tall, w / rect[2] * wide, color, far ? angle : -angle, far ? -1 : 1);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { map: { value: t }, rect: { value: new THREE.Vector4(...rect) }, back: { value: new THREE.Vector4(...(back ?? [0, 0, -1, 1])) } };
}
