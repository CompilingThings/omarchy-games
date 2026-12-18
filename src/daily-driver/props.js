const PROPS = {
  stand: () => trackProp('stand'), fan: () => trackProp('fan'), fan2: () => trackProp('fan', 1),
  pit: () => trackProp('pit'), gantry: () => trackProp('gantry'), tyres: () => trackProp('tyres'),
  post: () => trackProp('post'), mast: () => trackProp('mast'), wheelbig: () => trackProp('wheelbig'),
  tent: () => trackProp('tent'), camper: () => trackProp('camper'), van: () => trackProp('van'),
  pine0: () => trackProp('pine'), pine1: () => trackProp('pine', 1), pine2: () => trackProp('pine', 2),
  oak0: () => trackProp('oak'), oak1: () => trackProp('oak', 1), oak2: () => trackProp('oak', 2),
  palm0: () => trackProp('palm'), palm1: () => trackProp('palm', 1),
  birch0: () => trackProp('birch'), birch1: () => trackProp('birch', 1), bush: () => trackProp('bush'),
  rock0: () => trackProp('rock'), rock1: () => trackProp('rock', 1), rock2: () => trackProp('rock', 2),
  tower0: () => trackProp('tower'), tower1: () => trackProp('tower', 1), tower2: () => trackProp('tower', 2),
  tower3: () => trackProp('tower', 3), tower4: () => trackProp('tower', 4), tower5: () => trackProp('tower', 5),
  crane: () => trackProp('crane'), lighthouse: () => trackProp('lighthouse'), windmill: () => trackProp('windmill'),
  dish: () => trackProp('dish'), rackhall: () => trackProp('rackhall'), penguin: () => trackProp('penguin'),
  cone: () => trackProp('cone'), board: () => trackProp('board'), barrier: () => trackProp('barrier'),
  fence: () => trackProp('fence')
};

function trackProp(name, v = 0) {
  const k = new Kit(), pi = Math.PI, { sin, cos } = Math, sides = [-1, 1];
  const ink = mix(BLACK, P.blue, .035), slate = mix(BLACK, P.blue, .125),
    steel = mix(slate, WHITE, .25), alloy = mix(steel, WHITE, .38), snow = mix(WHITE, P.blue, .075),
    glass = mix(ink, P.cyan, .24), hot = mix(P.red, BLACK, .16), blue = mix(P.blue, BLACK, .36),
    ice = mix(P.cyan, WHITE, .62), gold = mix(P.yellow, WHITE, .36), lit = { glow: 1 };
  const shade = (low, high, base = .55) => (c, p, n, i) =>
    c.multiplyScalar(base + (1 - base) * Math.max(0, Math.min(1, (p.getY(i) - low) / (high - low))));
  const put = (g, c, x, y, z, o) => k.add(g, c, { at: [x, y, z], ...o });
  const block = (c, x, y, z, w, h, d, o) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
  const drum = (c, x, y, z, t, b, h, n, o) => put(cyl(t, b, h, n), c, x, y, z, o);
  const plane = (c, x, y, z, w, h, angle = pi / 2, o) =>
    put(new THREE.PlaneGeometry(w, h), c, x, y, z, { rot: [0, angle, 0], ...o });
  const vec = a => new THREE.Vector3(...a);
  function rod(c, a, b, r, n = 4, o, end = r, closed = false) {
    const dir = vec(b).sub(vec(a)), mid = vec(a).lerp(vec(b), .5);
    const g = new THREE.CylinderGeometry(end, r, dir.length(), n, 1, !closed);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    put(g, c, ...mid.toArray(), o);
  }
  function poly(c, points, o, two = false) {
    const p = [];
    for (let i = 2; i < points.length; i++) {
      p.push(...points[0], ...points[i - 1], ...points[i]);
      if (two) p.push(...points[0], ...points[i], ...points[i - 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    k.add(g, c, o);
  }
  function rail(x, y, half, count, center = 0) {
    for (let i = 0; i <= count; i++) {
      const z = center + half * (2 * i / count - 1);
      rod(steel, [x, y, z], [x, y + 1, z], .045);
    }
    for (const h of [.43, 1]) rod(alloy, [x, y + h, center-half], [x, y + h, center+half], .045);
  }
  if (name === 'stand') {
    const concrete = mix(steel, WHITE, .17);
    for (let i = 0; i < 8; i++) {
      const x = 3.58 - i * 1.02, y = .56 + i * .54;
      block(concrete, x, y - .28, 0, 1.02, .56, 20, { paint: shade(y - .56, y) });
      block(steel, x + .49, y - .09, 0, .07, .14, 20);
      block(concrete, x - .255, y + .135, 0, .51, .27, 1.48);
      plane(P.yellow, x + .003, y + .232, 0, 1.44, .068);
      for (const s of sides) {
        const u = x - .14;
        block(slate, u, y + .169, s * 5.34, .135, .338, 9.04, {paint:shade(y,y+.34,.22)});
        for (let j = 0; j < 14; j++) {
          const z = s * (1.12 + j * .648), h = y + .34;
          const c = (j + i * s + 14) % 14 < 2 ? snow : i < 3 ? blue : i < 6 ? P.cyan : slate;
          poly(c, [[u-.19,h,z-.28],[u-.19,h,z+.28],[u+.27,h,z+.25],[u+.27,h,z-.25]]);
          poly(c, [[u-.19,h,z+.27],[u-.19,h,z-.27],[u-.31,h+.47,z-.23],[u-.31,h+.47,z+.23]], { paint: shade(h,h+.47) }, i===7);
        }
      }
    }
    for (const s of sides) block(concrete, 4.24, .26, s*5.37, .5, .52, 9.26);
    for (const s of sides) rail(4.37, .52, 4.54, 6, s*5.36);
    block(concrete,4.30,.136,0,.4,.272,1.46);
    rail(-4.11, 4.34, 9.9, 10);
    for (const z of [-9.82,-5,0,5,9.82]) {
      block(slate, -4.18, 3.5, z, .33, 7, .26);
      rod(steel, [-4.15,3.69,z], [3.81,.18,z], .16);
      rod(steel, [-4.16,5.1,z], [-1.48,6.91,z], .13);
      rod(alloy, [-4.22,6.26,z], [4.23,7.48,z], .1);
      for (let j = 0; j < 9; j++) {
        const joint = i => [-4.18 + i * .92, i % 2 ? 6.98 + i * .084 : 6.26 + i * .133, z];
        rod(steel, joint(j), joint(j+1), .056);
      }
    }
    for (const s of sides) {
      const z = s * 9.91;
      for (let j = 0; j < 5; j++) {
        const x = 3.7 - j * 1.94, h = .5 + j * 1.03;
        rod(alloy, [x,h-.3,z], [x,h+1.06,z], .048);
      }
      rod(alloy, [3.7,1.56,z], [-4.06,5.68,z], .05);
    }
    block(snow, 0, 7.45, 0, 9, .26, 20, { rot: [0,0,.092] });
    block(blue, 4.39, 7.73, 0, .21, .54, 20);
    block(ice, 4.35, 7.45, 0, .22, .05, 20, lit);
    for (const z of [-7.5,-2.5,2.5,7.5]) block(gold, -.7, 7.17, z, .24, .09, 3, lit);
  }
  if (name === 'fan') {
    const jump = { limb: -.12 }, shirt = { ...jump, tint: 1 }, skin = mix(P.orange, snow, .33);
    for (const s of sides) {
      rod(slate, [.06,.047,.17*s], [0,.87,.088*s], .082, 4, jump, .119);
      const z=.17*s, l=z-.078, r=z+.078;
      poly(ink,[[-.039,0,l],[-.039,0,r],[.035,.136,r],[.035,.136,l]],jump);
      poly(ink,[[.035,.136,l],[.035,.136,r],[.206,0,r],[.206,0,l]],jump);
      poly(ink,[[-.039,0,l],[.035,.136,l],[.206,0,l]],jump);
      poly(ink,[[-.039,0,r],[.206,0,r],[.035,.136,r]],jump);
      const elbow = [.059, v ? 1.52 : 1.05, s*.345];
      rod(snow, [0,1.295,s*.138], elbow, .128, 3, shirt, .104);
      rod(skin, [.055,elbow[1]+(v?-.028:.028),s*.334], [.18,v ? 1.711 : .83,s*(v ? .48 : .29)], .075, 3, jump, .058, true);
    }
    drum(snow, 0,1.115,0,.258,.223,.61,5,{ ...shirt, scale: [.71,1,1], paint: shade(.8,1.4) });
    put(new THREE.CylinderGeometry(.137,.105,.234,5,1,true),skin,.015,1.522,0,jump);
    for(const s of sides) {
      const lens=[[.158,1.523,0],[.158,1.589,0],[.087,1.596,s*.119],[.095,1.538,s*.101]];
      poly(ink,s>0?lens:lens.reverse(),jump);
    }
    drum(ink,.012,1.68,0,.128,.164,.14,4,{...jump,rot:[0,pi/4,0],scale:[1.19,1,1.19]});
    poly(snow,[[.09,1.63,-.142],[.09,1.63,.142],[.259,1.61,.11],[.259,1.61,-.11]],shirt,true);
  }
  if (name === 'pit') {
    block(slate,-3.86,3.5,0,.28,7,12);
    block(steel,-.01,.06,0,7.98,.12,12,{glow:.2});
    block(ink,-.3,3.92,0,7.4,.22,12);
    block(snow,-.3,6.8,0,7.4,.4,12);
    block(blue,3.37,6.75,0,.1,.21,12);
    block(ice,3.35,6.59,0,.12,.06,11.85,lit);
    for (const s of sides) {
      block(steel,-.1,1.96,s*5.83,7.8,3.92,.34);
      block(snow,3.61,1.95,s*5.51,.74,3.9,.95);
      block(blue,3.97,.73,s*5.51,.06,1.45,.96);
      block(glass,-.67,5.37,s*5.86,6.56,2.54,.25,{ paint: shade(4,6.6), glow:.14 });
      for (let i=0;i<6;i++) block(alloy,-3.5+i*1.2,5.35,s*5.96,.08,2.5,.08);
      block(ink,3.35,1.94,s*5,.15,3.85,.09);
      block(ice,3.8,2.37,s*5.02,.075,2.55,.09,lit);
      for (let i=0;i<4;i++) {
        const x = -2.95+i*1.6;
        block(slate,x,1.39,s*5.41,1.51,2.56,.55);
        block(blue,x,1.63,s*5.11,1.46,1.92,.07,{glow:.12});
        for (const h of [.48,.69,.9,1.11,2.47]) plane(alloy,x,h,s*5.067,1.39,.035,s>0?pi:0);
        if(i%2===1) {
          block(ink,x,1.84,s*5.04,1.26,.79,.1);
          const angle=s>0?pi:0;
          plane(glass,x,1.84,s*4.98,1.18,.71,angle,{glow:.35});
          for(let j=0;j<5;j++) {
            const h=.14+.33*hash(i+s,j);
            plane(j===2?P.yellow:ice,x+.2*j-.4,1.61+h/2,s*4.97,.145,h,angle,{glow:.64});
          }
        }
      }
      for (const z of [1.73,4.1]) block(ice,0,3.73,z*s,6,.12,.27,lit);
      // Recessed door runners and the workshop floor markings.
      block(steel,3.51,3.4,s*4.98,.28,.2,.12);
      block(P.yellow,3.74,.69,s*5.023,.12,.84,.098,{glow:.27});
      for(let j=0;j<3;j++) block(ink,3.805,.41+.28*j,s*5.023,.012,.106,.102,{rot:[.32,0,0]});
      block(snow,0,.124,s*3.6,7.89,.012,.085);
      block(blue,0,.123,s*4.21,7.91,.01,1.03);
      for (const z of [1.24,3.72]) {
        block(slate,-3.35,1.66,z*s,.67,3.1,2.38);
        block(steel,-3,1.95,z*s,.06,1.3,2.31,{glow:.22});
        block(z>2?slate:hot,-2.88,.72,z*s,.98,1.17,2.32,{glow:.22,paint:shade(.1,1.32,.36)});
        block(alloy,-2.85,1.31,z*s,1.13,.085,2.38);
        for (let j=0;j<5;j++) {
          plane(ink,-2.387,.36+.19*j,z*s,2.18,.06);
          const u = z*s-.83+.4*j;
          block(ink,-2.93,1.95,u,.08,.39+.27*sin(j+z),j%2 ? .065:.13);
          const h=2.14+.13*sin(j+z);
          if(j%2) {
            block(alloy,-2.91,h,u,.12,.08,.25);
            block(P.orange,-2.91,3.84-h,u,.12,.18,.092,{glow:.21});
          } else block(P.yellow,-2.9,h,u,.12,.15,.16,{glow:.32});
        }
        block(ice,-2.92,2.71,z*s,.24,.086,2.33,lit);
      }
    }
    for(const y of [3.36,3.46,3.56]) block(alloy,3.56,y,0,.15,.077,10.1);
    block(snow,3.81,4.17,0,.36,1.27,12);
    // Pit sign +x at x=4, y=3.62..4.72, z=-5.5..5.5.
    block(ink,3.98,4.17,0,.04,1.1,11);
    block(slate,3.23,4.64,0,1.36,.26,12);
    block(glass,2.38,5.34,0,.35,2.59,11.8,{glow:.21, paint:shade(4.75,6.6,.18)});
    for (let j=0;j<10;j++) {
      const z = -5.4+1.2*j;
      plane(j%4===0 ? gold : ice,2.562,6.18,z,1.12,.38,pi/2,{glow:j%3===1 ? .54:.18});
      block(steel,2.58,5.43,z-.56,.1,2.32,.073);
    }
    rail(3.71,4.79,5.89,10);
  }
  if (name === 'gantry') {
    // Gantry sign +x at x=1, y=6.2..8.8, z=-12..12.
    block(ink,.93,7.5,0,.14,2.6,24);
    for (const s of sides) {
      const z=s*13.79;
      block(steel,0,.5,z,2.52,1,1.56,{paint:shade(0,1)});
      block(hot,0,.85,z,2.55,.2,1.58);
      for (const x of [-.89,.89]) {
        for (const t of sides) block(alloy,x,4.96,z+t*.64,.21,8.12,.21);
        for (let j=0;j<6;j++)
          rod(steel,[x,.96+j*1.3,z-.64*(-1)**j],[x,2.26+j*1.3,z+.64*(-1)**j],.087);
      }
      for (const t of sides) for (let j=0;j<6;j++)
        rod(steel,[-.89*(-1)**j,.96+j*1.3,z+t*.64],[.89*(-1)**j,2.26+j*1.3,z+t*.64],.09);
      block(slate,0,8.99,z,2.17,.25,1.58);
      block(P.red,0,9.23,z,.24,.26,.24,lit);
      for (const y of [6.07,8.93]) {
        block(alloy,.89*s,y,0,.23,.25,26.3);
        for (let j=0;j<7;j++)
          rod(steel,[.88*s,y,-13.1+j*3.74],[-.88*s,y,-11.23+j*3.74],.09);
      }
      block(blue,.9,7.5,s*12.52,.16,2.6,.94);
      block(ice,1,7.5,s*12.88,.05,2.55,.11,lit);
    }
    for (let j=0;j<16;j++) {
      const z=-13.12+j*1.64;
      rod(alloy,[-.89,j%2?6.1:8.9,z],[-.89,j%2?8.9:6.1,z+1.64],.13);
      if (j%2===0) block(steel,-.89,7.5,z,.19,2.82,.16);
    }
    for (const z of [-10,-6,-2,2,6,10]) {
      block(ink,.1,5.88,z,1,.25,1.64);
      block(ice,.1,5.74,z,.88,.08,1.44,lit);
      block(gold,.61,5.87,z,.06,.105,1.36,lit);
    }
  }
  if (name === 'tyres') {
    for (let j=0;j<4;j++) for (let i=-1;i<=1;i++) {
      const x=(j-1.5)*.75, z=i*.75, c=j<2?hot:snow;
      // Only the perimeter needs sidewalls. Darken the seam of each course.
      for(let m=0;m<8;m++) {
        const a=(m+.5)*pi/4;
        if (i*cos(a)<=0 && (j===0?-1:j===3?1:0)*sin(a)<=0) continue;
        for(let row=0;row<3;row++) {
          if(row===1 && i*cos(a)>.9 && (j-1.5)*sin(a)>.5) continue;
          const y=row/3;
          put(new THREE.CylinderGeometry(.375,.362,.3334,1,1,true,m*pi/4,pi/4),c,x,y+1/6,z,{paint:shade(y,y+.33,.28)});
        }
      }
      put(new THREE.RingGeometry(.191,.375,8),c,x,1,z,{rot:[-pi/2,0,0]});
    }
    block(ink,0,.485,0,2.55,.97,1.78);
    for(const s of sides) for(const t of sides) {
      const c=t<0?hot:snow, finish={paint:shade(.332,.668,.48)};
      plane(c,t*.5625,.5,s*1.126,1.125,.336,s>0?0:pi,finish);
      const band=[[1.125*t,.332,s*1.126],[1.395*t,.332,s*1.02],
        [1.395*t,.668,s*1.02],[1.125*t,.668,s*1.126]];
      poly(c,t===s?band:band.reverse(),finish);
    }
  }
  if (name === 'post') {
    for (const s of sides) for (const t of sides) {
      block(steel,s*.91,1.85,t*1.13,.14,3.7,.14);
      block(alloy,s*.91,.17,t*1.13,.32,.34,.32);
    }
    block(slate,.14,1.31,0,2.54,.19,2.66);
    for (const s of sides) {
      block(blue,0,1.87,s*1.13,1.86,.96,.11);
      block(glass,-.3,2.94,s*1.13,1.2,1.19,.07,{paint:shade(2.33,3.55)});
      rod(steel,[-.9,.15,s*1.13],[.9,1.29,s*1.13],.075);
      rod(alloy,[1.13,2.32,s*.63],[3.07,1,s*.63],.042);
      rod(alloy,[3.07,0,s*.63],[3.07,1,s*.63],.042);
    }
    block(glass,-.91,2.51,0,.1,2.28,2.33);
    for(const s of sides) {
      block(P.orange,.91,1.86,s*.85,.11,.96,.6);
      block(snow,.93,2.21,s*.85,.13,.15,.61);
      rod(alloy,[1.13,1.38,s*.63],[1.13,2.32,s*.63],.04);
    }
    block(snow,0,3.69,0,2.56,.19,2.87,{rot:[0,0,.07]});
    block(ice,.82,3.58,0,.24,.1,1.8,lit);
    for(let i=0;i<6;i++) block(steel,1.55+i*.28,1.14-i*.21,0,.31,.11,1.31);
    for (const s of sides) rod(slate,[1.21,1.25,s*.55],[3.08,.078,s*.55],.084);
    rod(alloy,[1,2,1.12],[1,5.39,1.12],.038);
    const flag = i => [1+.16*sin(i*1.52),5.35-i*.04,1.12+i*.32];
    for (let i=0;i<5;i++) {
      const a=flag(i),b=flag(i+1);
      poly(P.yellow,[a,b,[b[0],b[1]-.84,b[2]],[a[0],a[1]-.84,a[2]]],{limb:.5},true);
    }
  }
  if (name === 'mast') {
    drum(steel,0,.45,0,.25,.36,.9,8);
    drum(alloy,0,6.65,0,.085,.17,12,7);
    rod(alloy,[0,12.55,0],[1.66,13.57,0],.105,6);
    rod(steel,[0,11.94,0],[1.22,13.28,0],.055);
    const rot=[0,0,.47];
    block(slate,1.77,13.574,0,1.39,.25,2.37,{rot});
    for(const z of [-.86,-.29,.29,.86]) {
      block(steel,1.85,13.42,z,1.28,.12,.53,{rot});
      block(ice,1.9,13.34,z,1.14,.08,.46,{rot,...lit});
    }
  }
  if (name === 'cone') {
    put(box(.49,.067,.49,.02),ink,0,.034,0);
    drum(P.orange,0,.354,0,.042,.194,.58,12,{paint:shade(.06,.33)});
    for (const y of [.283,.47]) put(new THREE.CylinderGeometry(.042+(.61-y)*.262,.042+(.69-y)*.262,.08,12,1,true),snow,0,y,0,{glow:.26});
    put(new THREE.CircleGeometry(.03,10),ink,0,.645,0,{rot:[-pi/2,0,0]});
  }
  if (name === 'board') {
    block(steel,-.065,1,0,.086,1.98,.085);
    block(slate,-.065,.084,0,.43,.168,.48);
    put(box(.102,1.3,1,.018),ink,.035,1.5,0);
    // Brake sign +x at x=.09, y=.9..2.1, z=-0.45..0.45.
    block(snow,.085,1.5,0,.01,1.2,.9);
    for(const y of [1.12,1.88]) block(alloy,-.04,y,0,.056,.068,.89);
  }
  if (name === 'barrier') {
    for(const x of [-.75,.75]) {
      block(steel,x,.43,-.056,.12,.86,.13);
      for (const y of [.31,.71]) drum(alloy,x,y,.058,.035,.035,.075,5,{rot:[pi/2,0,0]});
    }
    for (let j=0;j<2;j++) for(let i=0;i<5;i++) {
      const line=(x,t)=>[x,.11+.4*j+.08*t,[0,.069,.026,.069,0,0][t]];
      poly(i===4?steel:alloy,[line(-1.5,i),line(1.5,i),line(1.5,i+1),line(-1.5,i+1)],{},true);
    }
  }
  if (name === 'fence') {
    for(const x of [-2.96,0,2.96]) {
      block(steel,x,1.43,0,.073,2.86,.073);
      rod(steel,[x,2.84,0],[x,3.48,.45],.034);
    }
    for (const y of [.25,1.1,1.95,2.84,3.46]) rod(alloy,[-3,y,y>3 ? .44:0],[3,y,y>3 ? .44:0],.017,3);
    for(let i=0;i<7;i++) for(const s of sides) {
      const x=-2.99+i*.745, a=s<0?1.5:0, b=1.5-a;
      poly(steel,[[x+a,.25,0],[x+a+.017,.25,0],[x+b+.017,2.84,0],[x+b,2.84,0]],{},true);
    }
  }
  if (name === 'wheelbig') {
    const at = (x,r,i) => [x,18+r*cos(i*pi/16),r*sin(i*pi/16)];
    const axle = { rot:[0,0,pi/2] };
    drum(steel,0,18,0,1.4,1.4,6.6,12,axle);
    for (const s of sides) {
      const x = s*1.64;
      for (const t of sides) {
        block(slate,s*4,.43,t*6.7,2.4,.86,3.3);
        rod(snow,[s*4,.55,t*6.7],[s*2.7,18,0],.71,6,{},.42);
        rod(P.cyan,[s*4.57,.73,t*6.7],[s*3.09,18,0],.106,4,lit);
      }
      rod(blue,[s*3.72,4.18,-5.43],[s*3.72,4.18,5.43],.28,5);
      drum(P.magenta,s*3.32,18,0,1.26,1.26,.24,16,{...axle,...lit});
      drum(gold,s*3.5,18,0,.8,.8,.2,12,{...axle,...lit});
      for (let i=0;i<32;i++) {
        rod(ice,at(x,15.83,i),at(x,15.83,i+1),.171,4,{glow:.63});
        rod(blue,at(x,13.75,i),at(x,13.75,i+1),.125,4,{glow:.32});
        rod(snow,at(x,i%2?13.75:15.83,i),at(x,i%2?15.83:13.75,i+1),.088);
        if (i%2) continue;
        rod(alloy,at(x,0,i),at(x,15.83,i),.098);

        for (let j=0;j<5;j++) {
          const c = [P.magenta,P.red,P.yellow,P.cyan][(i/2+j)%4];
          put(new THREE.PlaneGeometry(.38,1.35).rotateY(s*pi/2).rotateX(i*pi/16),c,...at(x+s*.12,3+j*2.4,i),lit);
        }
      }
    }
    for (let i=0;i<32;i+=2) {
      const [,y,z]=at(0,15.83,i), c=[hot,blue,P.orange,P.cyan][i/2%4];
      rod(alloy,at(-1.64,15.83,i),at(1.64,15.83,i),.12);
      block(slate,0,y-.33,z,.19,.7,.19);
      block(c,0,y-.67,z,2.45,.21,1.83,{glow:.46});
      block(glass,0,y-1.26,z,2.22,1.07,1.6,{paint:shade(y-1.8,y-.84,.18),glow:.52});
      block(c,0,y-1.88,z,2.36,.43,1.76,{glow:.31});
      for (const s of sides) plane(gold,1.116*s,y-1.15,z,1.29,.6,s*pi/2,{glow:.76});
    }
  }
  // Irregular faceted crowns. Displace shared corners by the same amount.
  const bark = mix(P.orange, ink, .83), leaf = mix(P.green, P.cyan, .23+v*.11),
    moss = mix(leaf,ink,.6), sway = {limb:.02};
  function clump(c,x,y,z,w,h,d,seed,detail=0,stone=false) {
    const g=new THREE.IcosahedronGeometry(1,detail), p=g.attributes.position;
    g.rotateY(seed).rotateZ(.42*sin(seed));
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i), b=p.getY(i), e=p.getZ(i);
      const f=.8+.4*hash(Math.round(a*49)+seed,Math.round(e*51)+Math.round(b*35));
      const yy=y+b*f*h;
      p.setXYZ(i,x+a*f*w,stone ? Math.max(0,Math.min(y+h*.84,yy)) : yy,z+e*f*d);
    }
    g.computeVertexNormals();
    k.add(g,c,{limb:stone?0:.02, paint:(col,p,n,i)=>{
      const t=(p.getY(i)-y)/h;
      if(stone) col.lerp(bark,.21*Math.abs(n.getX(i)));
      return col.multiplyScalar((stone ? .76:.68)+t*.33+.15*n.getY(i)+.1*n.getZ(i));
    }});
  }
  if(name==='rock') {
    const c=mix(steel,bark,.21+v*.24), h=[.73,1.23,.49][v];
    clump(c,0,h*.47,0,1.34,h,.97,v+2,1,true);
    for(let j=0;j<3;j++) {
      const a=2.5*j+v;
      clump(mix(c,alloy,.09),1.04*cos(a),.19*h,.75*sin(a),.54,.49*h,.52,7+j+v,0,true);
    }
  }
  if(name==='bush') {
    clump(moss,0,.49,0,1.33,.77,.87,13);
    clump(mix(moss,leaf,.48),-.28,.96,-.08,.94,.77,.72,34);
    for(const s of sides) {
      clump(mix(leaf,moss,.33),s*.91,.51,s*.22,.75,.69,.65,23+s);
      clump(mix(leaf,moss,.18),s*.53,.58,-s*.51,.68,.56,.59,30+s);
    }
  }
  if(name==='oak' || name==='birch') {
    const birch=name==='birch', wood=birch?mix(snow,bark,.18):bark;
    const h=birch ? 10.3+v*1.68 : 8.9+v*1.25, r=birch ? .22:.49;
    const bend=[.36-.32*v,h*.34,-.22];
    rod(wood,[0,0,0],bend,r,6,{paint:shade(0,h*.3,.42)},r*.6);
    rod(wood,bend,[0,h*.84,.15],r*.65,6,{},.09);
    if(birch) for(let i=0;i<8;i++) {
      const q=(i+.65)/9, rad=r*(1-q*.4)+.005;
      put(new THREE.CylinderGeometry(rad,rad+.003,.047+.105*hash(i),4,1,true,i*4,2.8),slate,
        bend[0]*q,bend[1]*q,bend[2]*q);
    }
    for(let i=0;i<(birch?7:9);i++) {
      const a=i*2.4+v, dx=cos(a), dz=sin(a);
      const d=(birch?1.38:3.02)*(1-.075*i)*(.86+.33*hash(i,v+4));
      const y=h*(.52+i*(birch ? .061:.042))+.46*sin(a);
      const joint=[dx*d*.64,y-h*(birch ? .18:.115),dz*d*.64];
      const start=i<3?bend:vec(bend).lerp(vec([0,h*.84,.15]),(i-2)*.076).toArray();
      rod(wood,start,vec(start).lerp(vec(joint),1.056).toArray(),r*.43,4,{},r*.26);
      rod(wood,vec(joint).lerp(vec([dx*d,y,dz*d]),-.077).toArray(),[dx*d,y,dz*d],r*.29,3,{},.058);
      const width=(birch?1.31:2.28)*(.84+.3*hash(i+3,v));
      const c=mix(moss,leaf,.26+.5*i/9+.16*sin(i*5+v));
      clump(birch ? mix(c,P.yellow,.13) : c,dx*d,y,dz*d,width,birch?2.21:1.77,width*.91,i+7*v,i===2||i===6?1:0);
    }
  }
  if(name==='pine') {
    const h=[11.6,13.88,8.9][v], w=[2.24,1.87,2.4][v];
    drum(bark,0,h*.4,0,.09,.32,h*.8,7,{paint:shade(0,h*.24)});
    for(let i=0;i<7;i++) {
      const y=h*(.14+i*.104), r=w*(1-i*.106);
      const top=[.18*sin(v+i),i===6?h:y+.278*h,.11*cos(i*2)];
      const edge = j => {
        j%=20;
        const a=j*pi/10+i*2.2, f=r*((j%2 ? .58:.87)+.23*hash(i+v,j));
        return [f*cos(a),y+(j%2 ? .051:.001)*h+.35*hash(j+1,i),f*sin(a)];
      };
      for(let j=0;j<20;j++) {
        const a=edge(j), b=edge(j+1);
        const c=mix(ink,moss,.54+i*.062+.1*sin(j));
        poly(c,[a,top,b],{...sway,paint:shade(y,top[1],.68)});
        poly(mix(ink,c,.51),[a,b,[0,y+.12*h,0]],sway);
        if(i<6 && j%4===0) {
          const tip=[a[0]*1.12,a[1]-.091,a[2]*1.12];
          const fork=[a[0]*.61,a[1]+h*.086,a[2]*.61];
          for(const s of sides) {
            const side=edge(j+20+s), wing=[side[0],side[1]+.08,side[2]];
            poly(mix(c,leaf,.09),[fork,wing,tip],{...sway,paint:shade(tip[1],fork[1],.45)},true);
          }
        }
      }
    }
  }
  if(name==='palm') {
    const h=9.1+2.1*v;
    const trunk=t=>[1.33*t*t-.31*t,t*h,.5*sin(t*pi)];
    for(let j=0;j<7;j++) {
      rod(mix(bark,P.yellow,.21),trunk(j/7),trunk((j+1)/7),.29-j*.012,6,
        {paint:shade(j*h/7,(j+1)*h/7,.37)},.255-j*.012);
    }
    drum(moss,1.02,h,0,.35,.24,.72,6,sway);
    for(let j=0;j<12;j++) {
      const a=2.4*j+v, dx=cos(a), dz=sin(a), f=j/11;
      function frond(t,s) {
        const d=t*(4.42-1.76*f), side=s*(.27+.34*sin(t*pi));
        return [1.02+d*dx+side*dz,h+sin(t*pi)*(1.08+f)+t*(3.8*f-2.33)-Math.abs(s)*.31,d*dz-side*dx];
      }
      const c=mix(moss,leaf,.17+.48*f);
      for(const s of sides) {
        const p=frond(0,0), q=frond(.42,0), r=frond(.76,0), tip=frond(1,0);
        const a=frond(.36,s), b=frond(.69,s);
        for(const face of [[p,q,a],[q,r,b,a],[r,tip,b]])
          poly(s===1?c:mix(c,ink,.26),face,sway,true);
        // Short cuts in the trailing edges break up the outline.
        for(const t of [.28,.48,.69])
          poly(mix(c,ink,s>0 ? .07:.26),[frond(t-.1,s*.45),frond(t+.18,s*1.18),frond(t+.045,s*.44)],sway,true);
      }
    }
  }
  if(name==='tent') {
    // Tensioned fly with a ridge, swept corners and a folded entrance.
    const cloth=mix(P.orange,P.yellow,.32);
    for(const s of sides) {
      const crest=[0,2.35,0], rim=[0,1.89,s*1.61];
      for(const t of sides) {
        const knee=[t*2.11,1.89,s*1.61], foot=[t*2.18,.04,s*1.67];
        poly(cloth,[crest,knee,rim],{paint:shade(1.8,2.4,.68)},true);
        poly(t===1?P.orange:hot,[crest,[t*2.11,1.83,0],knee],{},true);
        rod(snow,[t*2.11,1.81,s*1.59],foot,.04);
        rod(ink,knee,[t*2.67,.025,s*2.05],.013,3);
        rod(snow,knee,crest,.032,4);
        block(slate,...foot,.21,.08,.21);
        if(t===1) {
          poly(blue,[knee,foot,[2.17,.04,1.29*s],[2.13,1.88,.66*s]],{paint:shade(0,1.89)},true);
          rod(P.yellow,[2.17,.04,1.29*s],[2.13,1.88,.66*s],.024);
        }
      }
      poly(blue,[[-2.11,1.89,s*1.61],[2.11,1.89,s*1.61],[2.18,.04,s*1.67],[-2.18,.04,s*1.67]],{paint:shade(0,1.91,.38)},true);
      block(glass,0,1.19,s*1.651,2.68,.64,.036,{rot:[-.032*s,0,0]});
      block(snow,0,1.19,s*1.68,.06,.62,.032);
      block(cloth,0,1.81,s*1.63,4.3,.24,.066);
      block(cloth,s*2.13,1.81,0,.052,.24,3.32);
    }
    block(blue,-2.13,.94,0,.048,1.87,3.34);
    block(slate,0,.045,0,4.36,.09,3.39);
    block(blue,-2.155,.98,0,.087,1.96,.16);
    rod(gold,[0,2.35,0],[0,2.03,0],.083,6,lit);
    block(alloy,-.83,.74,0,.96,.09,2.26);
    for(const s of sides) {
      rod(steel,[-1.16,.11,s*.99],[-.5,.73,s*.99],.047);
      rod(steel,[-.5,.11,s*.99],[-1.16,.73,s*.99],.047);
      block(slate,-.86,.95,s*.37,.64,.37,.63);
    }
  }
  if(name==='van' || name==='camper') {
    const camp=name==='camper', paint=camp?P.cyan:blue, length=camp?3.08:2.64;
    // Longitudinal body sections from tail to nose.
    const sections=[[-length,.89,1.12,2.16],[-length+.13,1,1.17,2.31],
      [length-(camp ? .61:1.31),1,1.17,2.31],[length-(camp ? .42:1.03),1,1.16,2.26],
      [length-(camp ? .18:.53),.99,1.12,1.29],[length-.07,.955,1.04,1.16],[length,.9,.88,1.02]];
    const ring=([x,w,y,h])=>[[x,.29,-w*.88],[x,.29,w*.88],[x,.46,w],[x,y,w],
      [x,h-.1,w*.93],[x,h,w*.84],[x,h,-w*.84],[x,h-.1,-w*.93],[x,y,-w],[x,.46,-w]];
    const rings=sections.map(ring);
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<10;j++) {
      const a=rings[i], b=rings[i+1], l=(j+1)%10;
      const window=(i===3 && j>=4 && j<=6) || ((j===3||j===7) && (i===2||i===3||camp&&i===1));
      const c=window?glass:j===0||j===1||j===9?ink:j===2||j===8?paint:snow;
      poly(c,[a[j],b[j],b[l],a[l]],{paint:shade(window?1.16:.29,window?2.22:1.07,window ? .29:.48)});
    }
    poly(snow,rings[0]);
    poly(paint,rings[6].slice().reverse());
    for(const s of sides) {
      for(const t of sides) {
        const x=t*(length-.94), z=s*.942;
        put(new THREE.CylinderGeometry(.357,.357,.254,10,1,true),ink,x,.357,z,{rot:[pi/2,0,0]});
        for(const [r,c,d] of [[.357,ink,1.07],[.222,alloy,1.075],[.112,slate,1.08]])
          put(new THREE.CircleGeometry(r,r<.3?(camp?5:6):10,pi/2),c,x,.357,s*d,{rot:[0,s>0?0:pi,0]});
      }
      const angle=s===1?0:pi;
      const cab=length-(camp ? .61:1.31);
      plane(snow,0,.94,s*1.004,2*length-.32,.087,angle);
      plane(ink,cab-.31,1.052,s*1.006,.25,.05,angle);
      plane(hot,-length-.005,.78,s*.758,.17,.6,-pi/2,{glow:.56});
      plane(ice,length+.005,.843,s*.647,.39,.174,pi/2,{glow:.7});
      if(camp) {
        for(const x of [-1.48,.12,1.32]) rod(snow,[x,1.16,s],[x,2.24,s*.92],.048,3);
        rod(snow,[length-.18,1.13,s*.974],[length-.43,2.22,s*.905],.059,3);
        for(const y of [.66,.72]) plane(ink,-.64,y,s*1.003,.68,.032,angle);
      }
      else {
        block(ink,cab+.38,1.39,s*1.063,.17,.26,.235);
        plane(alloy,cab+.288,1.39,s*1.085,.15,.188,-pi/2);
        plane(steel,-.49,1.67,s*.978,1.86,.023,angle);
        plane(slate,cab-.493,.821,s*1.008,.018,.667,angle);
        plane(steel,-1.17,.62,s*1.004,.58,.028,angle);
        const x=cab-.44;
        poly(glass,[[x,1.17,s*1.006],[x,2.2,s*.938],[x+.46,2.2,s*.938],[x+.46,1.17,s*1.006]],{},true);
      }
    }
    if(!camp) block(ink,length-.02,.427,0,.14,.157,1.82);
    plane(glass,-length-.008,1.65,0,1.57,.83,-pi/2,{paint:shade(1.19,2.08,.4)});
    plane(ink,length+.01,.703,0,.87,.364);
    for(const h of [.61,.7,.79]) plane(steel,length+.018,h,0,.78,.027);
    if(camp) block(snow,-.34,2.42,0,4.74,.38,1.68,{rot:[0,0,.025]});
  }
  if(name==='tower') {
    const h=[25,32,41,50,59,70][v], top=h-[3,4,6,9,5,11][v];
    const accent=[P.cyan,P.yellow,P.magenta,ice,P.red,P.blue][v];
    const wall=mix(ink,accent,.055+.01*v), trim=mix(slate,alloy,.11*(v%3));
    block(wall,0,top/2,0,13.66,top,13.66,{paint:shade(0,top,.36)});
    block(trim,0,1.57,0,13.96,3.14,13.96);
    block(steel,0,top-.28,0,14,.56,14);
    block(accent,0,top-.68,0,13.92,.21,13.92,{glow:.77});
    const cols=[6,5,4,4,3,3][v], rows=Math.floor((top-3)/(v===5?3.64:3.2));
    for(let side=0;side<4;side++) {
      const a=side*pi/2;
      const window=(c,x,y,w,d,glow,z=6.847)=>plane(c,x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,d,a,
        {glow,paint:shade(y-d*.5,y+d*.3,.45)});
      for(let i=0;i<rows;i++) {
        const dy=(top-4.16)/rows, y=3.29+dy*(i+.5);
        for (let j=0;j<cols;j++) {
          const u=hash(j+side*7,i+v*32), warm=hash(i+v*24,side+j*.02)>.48;
          const on=u>.52 || (i===rows-1 && v%2===1);
          const x=(j-(cols-1)/2)*12.39/cols;
          window(on?(warm?gold:ice):mix(glass,wall,u), x,y,12.39/cols-[.26,.66,.18][v%3],
            dy*[.52,.69,.36][v%3],on ? .25+.64*hash(j,i+v):.015);
        }
      }
      window(glass,0,1.47,11,2.63,.26,6.99);
      window(steel,0,1.23,2.6,2.46,.06,6.994);
      if(v<4) window(wall,0,1.13,2.31,2.26,.13,6.999);
      window(accent,0,2.9,11.8,.12,.86,7);
      if(v%2===0) window(accent,6.33,top*.5,.17,top-1.6,.66);
      else window(steel,-6.17,top*.5,.72,top-1.4,.1);
    }
    const crown=[2.1,3,4.4,3.9,3.5,5.8][v];
    block(trim,0,top+crown/2,0,10.5,crown,10.5);
    block(accent,0,top+crown-.41,0,10.61,.2,10.61,{glow:.56});
    block(slate,0,top+crown+(h-top-crown)*.27,0,6,(h-top-crown)*.54,6);
    if(v<3) {
      for(const s of sides) {
        block(steel,3.86*s,top+crown+.29,0,1.22,.58,6.3);
        if(v!==2) {
          block(trim,6.44*s,top/2,6.44,1.04,top,1.04);
          block(accent,6.54*s,top/2,6.96,.19,top-1,.07,{glow:.38});
        }
      }
    }
    rod(steel,[1,top+crown,1],[1,h-.15,1],.13);
    block(P.red,1,h-.134,1,.32,.268,.32,lit);
  }
  if(name==='rackhall') {
    block(steel,0,3.89,0,39.88,7.78,19.83,{paint:shade(0,8)});
    block(snow,0,6.92,0,40,1.92,20);
    block(slate,0,.52,0,40,1.04,20);
    for(const s of sides) {
      const angle=s===1?0:pi;
      block(blue,0,6.23,10.02*s,39.92,.41,.08);
      block(ice,0,5.89,9.98*s,39.8,.09,.04,lit);
      plane(ink,0,3.44,10.01*s,37,4.72,angle);
      for(let j=0;j<10;j++) {
        const x=(j-4.5)*3.62;
        // Dark cabinet fronts sit behind a continuous blue reflection.
        plane(glass,x,3.48,s*10.02,3.51,4.52,angle,{paint:shade(1,5.7,.27),glow:.4});
        for (const t of sides) {
          const z=s*10.04, u=x+t*1.01;
          plane(mix(glass,slate,.55),u,3.35,z,1.41,4.31,angle,{paint:shade(1,5.5,.27),glow:.17});
          for(let i=0;i<5;i++) {
            const y=1.71+i*.82;
            plane(mix(ink,glass,.52*i/4),u,y,s*10.05,1.32,.69,angle,{glow:.11});
            plane(hash(i,j+t)>.76?P.green:ice,u-.26*t,y+.1,s*10.065,.32,.072,angle,lit);
          }
        }
        plane(ice,x,5.49,10.06*s,.47,.2,angle,lit);
        if(j%2===0) {
          plane(alloy,x-1.81,3.44,s*10.1,.16,4.92,angle);
          const z=s*10.08;
          const glint=[[x-.38,2.16,z],[x-.27,2.16,z],[x+1.8,5.68,z],[x+1.43,5.68,z]];
          poly(mix(glass,ice,.14),s>0?glint:glint.reverse(),{paint:shade(2,5.68,.15)});
        }
      }
      for(let j=0;j<3;j++) {
        const z=(j-1)*5.81;
        plane(slate,s*20.01,3.21,z,5.12,4.78,s*pi/2);
        for(let i=0;i<5;i++) plane(steel,s*20.03,1.36+i*.91,z,4.82,.33,s*pi/2);
      }
      for(let j=0;j<4;j++) {
        const x=(j-1.5)*9.5, z=s*4.67;
        block(alloy,x,8.28,z,7.97,1.04,7.57);
        put(new THREE.CircleGeometry(3.26,12),ink,x,8.84,z,{rot:[-pi/2,0,0]});
        for(let i=0;i<6;i++) {
          const a=i*pi/3;
          const pt=(r,t)=>[x+r*cos(a+t),8.96,z+r*sin(a+t)];
          poly(steel,[pt(.35,0),pt(2.72,.22),pt(3,-.32),pt(.58,-.63)]);
        }
        put(new THREE.CircleGeometry(.64,6),alloy,x,9,z,{rot:[-pi/2,0,0]});
      }
    }
  }
  if(name==='dish') {
    const tilt=.74, y=25-3.12*cos(tilt)-11.6*sin(tilt);
    const onDish=(x,h,z)=>[x*cos(tilt)+h*sin(tilt),y+h*cos(tilt)-x*sin(tilt),z];
    const dishPt=(a,r,h)=>onDish(r*cos(a),h,r*sin(a));
    drum(steel,0,.66,0,4.82,5.43,1.32,12);
    drum(slate,0,2.16,0,3.55,3.55,1.78,12);
    drum(ice,0,2.54,0,3.61,3.61,.17,12,lit);
    for(const s of sides) {
      for(const t of sides)
        rod(alloy,[s*2.15,2.77,t*1.47],[-1.68,y-1.76,t*1.47],.74,6,{},.48);
      drum(blue,-1.68,y-1.76,s*1.59,1.63,1.63,1.38,10,{rot:[pi/2,0,0]});
      rod(steel,[-1.68,y-1.76,s*1.47],onDish(0,0,s*1.47),.78,6);
    }
    const profile=[[11.6,3.12],[8.7,1.75],[5.8,.78],[2.9,.19],[.01,0]];
    const rot=[0,0,-tilt];
    put(lathe(profile,24),snow,0,y,0,{rot,paint:shade(y-4,y+8,.63)});
    put(lathe([[.01,-.37],[5.8,.49],[11.6,2.84],[11.6,3.12]],24),alloy,0,y,0,{rot});
    for(let i=0;i<12;i++) {
      const a=i*pi/6;
      rod(steel,onDish(0,-2.45,0),dishPt(a,11.52,2.72),.141);
      if(i%3===0) rod(slate,dishPt(a,10.25,2.41),onDish(0,8,0),.092,5);
    }
    drum(slate,...onDish(0,8,0),.72,.42,1.87,8,{rot});
    drum(hot,...onDish(0,8.92,0),.69,.71,.24,8,{rot,...lit});
  }
  if(name==='lighthouse') {
    drum(steel,0,.52,0,3.98,4.62,1.04,12);
    for(let i=0;i<5;i++) {
      const r=3.61-.28*i;
      put(new THREE.CylinderGeometry(r-.28,r,4,18,1,true),i%2?hot:snow,0,3+4*i,0,
        {paint:shade(1,13,.53)});
      if(i) for(const s of sides) {
        const x=(r-.14)*s;
        plane(slate,x+.042*s,3+4*i,0,.75,1.42,s*pi/2,{rot:[0,s*pi/2,.07*s,"ZXY"]});
        plane(gold,x+.078*s,3+4*i,0,.51,1.17,s*pi/2,{glow:.6,rot:[0,s*pi/2,.07*s,"ZXY"]});
      }
    }
    block(slate,3.48,2.33,0,.31,2.65,1.51);
    block(bark,3.61,2.26,0,.16,2.52,1.23);
    for(let i=0;i<4;i++) block(alloy,4.71-.31*i,.135+.25*i,0,.35,.27,2.08);
    drum(slate,0,21,0,3.31,2.12,.88,16);
    drum(snow,0,21.83,0,1.96,1.96,.79,12);
    drum(gold,0,23.57,0,1.76,1.76,2.73,16,lit);
    drum(slate,0,25,0,2.18,2.18,.24,16);
    drum(hot,0,25.86,0,.38,2.29,1.54,16);
    rod(ink,[0,26.49,0],[0,28.22,0],.11,6);
    for(let i=0;i<10;i++) {
      const at=(r,y,j=i)=>[r*cos(j*pi/5),y,r*sin(j*pi/5)];
      rod(ink,at(3.09,21.38),at(3.09,22.56),.062);
      rod(ink,at(3.09,22.56),at(3.09,22.56,i+1),.067);
      rod(slate,at(1.76,22.18),at(1.76,25),.089);
    }
  }
  if(name==='windmill') {
    const wall=mix(P.yellow,alloy,.34);
    drum(wall,0,5.67,0,2.34,4.1,11.34,12,{paint:shade(0,8,.43)});
    drum(bark,0,11.54,0,2.73,2.85,.55,12);
    drum(slate,0,13.32,0,.71,2.91,3.1,12);
    drum(hot,0,14.96,0,.13,.8,.41,8);
    for(let i=0;i<6;i++) {
      const a=pi*i/3;
      for (const y of [3.45,8.61]) {
        const r=4.12-y*.155;
        plane(bark,r*sin(a),y,r*cos(a),1.01,1.87,a,{rot:[-.154,a,0,'YXZ']});
        plane(gold,(r+.04)*sin(a),y,(r+.04)*cos(a),.78,1.53,a,{rot:[-.154,a,0,'YXZ'],glow:.53});
      }
    }
    drum(bark,0,5.51,0,4.22,4.22,.24,10);
    for(let i=0;i<10;i++) {
      const edge=(j,y)=>[4.08*cos(j*pi/5),y,4.08*sin(j*pi/5)];
      rod(bark,edge(i,5.6),edge(i,6.57),.064,3);
      rod(bark,edge(i,6.57),edge(i+1,6.57),.073,3);
    }
    block(bark,4,1.29,0,.33,2.58,1.65);
    drum(ink,2.55,12.49,0,.65,.65,3.91,10,{rot:[0,0,pi/2]});
    drum(hot,4.62,12.49,0,.47,.59,.42,10,{rot:[0,0,pi/2]});
    for(let i=0;i<4;i++) {
      const a=i*pi/2+.56;
      const pt=(r,b=0)=>[4+.11*b,12.49+r*cos(a)+b*sin(a),r*sin(a)-b*cos(a)];
      rod(bark,pt(0),pt(11.68),.24,5,{},.127);
      rod(bark,pt(2.3,1.11),pt(11.61,2.1),.086);
      for(let j=0;j<=9;j++) rod(bark,pt(2.36+j*1.02),pt(2.36+j*1.02,1.28+.115*j),.055);
      poly(snow,[pt(3.36,.12),pt(3.36,1.16),pt(10.54,1.91),pt(10.54,.12)],{paint:shade(3,23,.64)},true);
      poly(hot,[pt(10.54,.12),pt(10.54,1.91),pt(11.55,2.04),pt(11.55,.12)],{},true);
    }
  }
  if(name==='crane') {
    const yellow=mix(P.orange,P.yellow,.67);
    block(steel,0,.82,0,6,1.64,6);
    for(let i=0;i<4;i++) {
      const pt=(j,y)=>[1.57*cos(pi*.5*j+pi/4),y,1.57*sin(pi*.5*j+pi/4)];
      rod(yellow,pt(i,1.55),pt(i,26.84),.173);
      for(let j=0;j<8;j++)
        rod(yellow,pt(i+j%2,1.56+j*3.14),pt(i+1-j%2,4.7+j*3.14),.111,3);
    }
    block(slate,0,26.85,0,3.51,.84,3.51);
    drum(steel,0,27.48,0,1.54,1.61,.58,12);
    for(const t of sides) for(const u of sides)
      rod(yellow,[t,27.64,u],[t,30.64,u],.16);
    block(yellow,1.67,28.7,1.56,2.59,2.97,1.63);
    block(glass,1.72,29.13,1.62,2.72,1.78,1.71,{paint:shade(28,30,.26),glow:.34});
    for(const s of sides) {
      const pt=(j)=>[-10+j*3.23,30.56+(j%2)*1.87,s*(j%2 ? .07:1.06)];
      rod(yellow,pt(0),pt(14),.192);
      for(let j=0;j<14;j++) rod(yellow,pt(j),pt(j+1),.13,3);
      rod(yellow,[0,30.55,s*1.06],[0,38,0],.16);
      rod(steel,[0,38,0],[s>0?25.53:-6.77,32.43,0],.074);
      rod(ink,[22,30.5,s*.61],[22,15.87,0],.055);
    }
    block(yellow,12.61,32.46,0,39,.22,.31);
    for(let i=0;i<4;i++) block(steel,-9.22+i*1.24,29.67,0,1.13,1.82,2.82);
    block(slate,22,30.31,0,1.21,.78,2.4);
    block(P.orange,22,15.49,0,.96,1.15,.86);
    put(ring(.51,.121,10,pi*1.59),ink,22,14.47,0,{rot:[0,0,pi*.47]});
    for(const x of [-9.9,0,35]) block(P.red,x,x===0?38:30.81,0,.36,.54,.36,lit);
  }
  if(name==='penguin') {
    // A waving, pear-shaped balloon with a heart-shaped white bib.
    const dark=mix(BLACK,P.blue,.031);
    function oval(c,x,y,z,w,h,d,n,m,tilt=0,o) {
      put(ball(1,n,m),c,x,y,z,{scale:[w,h,d],rot:[tilt,0,0],...o});
    }
    put(lathe([[.02,.12],[1.13,.21],[1.72,.69],[2.01,1.54],[2.03,2.35],[1.79,3.46],
      [1.73,4.2],[1.58,4.93],[1.23,5.51],[.73,5.87],[.001,6]],14),dark,0,0,0,
      {scale:[.87,1,1],paint:shade(.1,4.5,.43)});
    oval(snow,1.11,2.34,0,.83,1.826,1.46,12,7,0,{paint:shade(.34,2.56,.48)});
    for(const s of sides) {
      oval(snow,1.19,4.17,s*.57,.46,1.04,.76,8,5,-s*.18);
      oval(ink,1.617,4.36,s*.59,.103,.286,.179,6,4);
      oval(WHITE,1.703,4.459,s*.59-.034,.047,.083,.062,5,3,0,lit);
      oval(P.yellow,.91,.355,s*.91,1.04,.355,.737,8,4);
    }
    oval(P.yellow,1.742,3.87,0,.642,.32,.64,9,4);
    oval(dark,.06,2.59,-2.02,.48,1.47,.46,7,4,.59);
    oval(dark,.12,3.76,2.22,.49,1.63,.47,7,4,.77);
  }
  // Level the feet of tilted trunks at the ground plane.
  if(['bush','palm','oak','birch'].includes(name))
    for(let i=1;i<k.position.length;i+=3) if(k.position[i]<.1) k.position[i]=0;
  const geometry = k.done();
  if(name==='rackhall') geometry.scale(20/20.03,1,10/10.1);
  return geometry;
}
