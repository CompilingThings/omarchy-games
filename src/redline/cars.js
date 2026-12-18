function carParts() {
  const team = mix(WHITE, BLACK, .035), pearl = mix(WHITE, P.blue, .08);
  const ink = mix(BLACK, WHITE, .004), carbon = mix(BLACK, P.blue, .022);
  const rubber = mix(BLACK, WHITE, .014), graphite = mix(BLACK, WHITE, .053);
  const titanium = mix(WHITE, BLACK, .56), steel = mix(P.blue, WHITE, .17);
  const glass = mix(BLACK, mix(P.blue, P.cyan, .38), .092);
  const red = P.red.clone().multiply(P.red), ice = mix(WHITE, P.cyan, .25);
  const proto = new Kit(), gt = new Kit(), wheel = new Kit();
  const lampsFront = new Kit(), lampsRear = new Kit(), gtLampsFront = new Kit(), gtLampsRear = new Kit();
  const lamps = new Set([lampsFront, lampsRear, gtLampsFront, gtLampsRear]);
  const V = p => new THREE.Vector3(...p);
  const between = (a, b, t) => V(a).lerp(V(b), t).toArray();
  const seq = (n, fn) => Array.from({length: n}, (_, i) => fn(i));
  const material = (k, c) => ({tint: +(c === team), glow: +lamps.has(k)});

  // Skin a grid of cross sections. Columns run from the spine out and down,
  // rows from tail to nose. Share normals across paint boundaries.
  function skin(k, rows, paint, {pair = true, reverse = false, flat = false, seam = false, loop = false} = {}) {
    const points = rows.map(row => row.map(V));
    const normals = points.map(row => row.map(() => new THREE.Vector3()));
    const faces = [];
    function triangle(a,b,c,color) {
      const vertices = [a,b,c].map(([i,j]) => points[i][j]);
      const normal = new THREE.Triangle(...vertices).getNormal(new THREE.Vector3());
      if (!normal.lengthSq()) return;
      if (!flat) for (const [i,j] of [a,b,c]) normals[i][j].add(normal);
      faces.push({indices:[a,b,c],normal,color});
    }
    for (let i=0; i<rows.length-1; i++) for (let j=0; j<rows[i].length-1; j++) {
      const c = typeof paint === 'function' ? paint(i,j) : paint;
      if (!c) continue;
      const a=[i,j], b=[i,j+1], d=[i+1,j], e=[i+1,j+1];
      triangle(a,b,d,c);
      triangle(d,b,e,c);
    }
    for (const row of normals) {
      if (loop) row.at(-1).copy(row[0].add(row.at(-1)));
      for (const n of row) n.normalize();
    }
    for (const {indices,normal,color} of faces) for (const side of pair ? [1,-1] : [1]) {
      for (const index of (side < 0) !== reverse ? [0,2,1] : [0,1,2]) {
        const [i,j] = indices[index], p = points[i][j];
        const n = flat ? normal : normals[i][j];
        const s = reverse ? -1 : 1;
        k.position.push(p.x,p.y,p.z*side);
        if (seam && j===0) {
          const m = Math.hypot(n.x,n.y) || 1;
          k.normal.push(s*n.x/m,s*n.y/m,0);
        } else k.normal.push(s*n.x,s*n.y,s*side*n.z);
        k.color.push(color.r,color.g,color.b);
        k.mat.push(+lamps.has(k),0,+(color===team));
      }
    }
  }
  function part(k, geometry, color, at, rot=[0,0,0], pair=false) {
    const options = {...material(k,color), at, rot};
    k.add(geometry,color,options);
    if (pair) k.add(geometry,color,{...options,at:[at[0],at[1],-at[2]],rot:[-rot[0],-rot[1],rot[2]],scale:[1,1,-1]});
  }
  function block(k,c,at,size,rot,pair=false) {
    part(k,new THREE.BoxGeometry(...size),c,at,rot,pair);
  }
  function bar(k,c,a,b,w,h=w,pair=true) {
    const dir = V(b).sub(V(a));
    const g = new THREE.BoxGeometry(dir.length()+.001,w,h);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),dir.normalize()));
    part(k,g,c,between(a,b,.5),undefined,pair);
  }
  function path(k,c,pts,w,h=w,pair=true) {
    for (let i=1;i<pts.length;i++) bar(k,c,pts[i-1],pts[i],w,h,pair);
  }
  // Thin plates in the side, plan and end elevations.
  function plate(k,c,outline,depth,thickness,plane='xy',pair=true) {
    const shape = new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
    g.translate(0,0,depth-thickness/2);
    if (plane==='xz') g.rotateX(Math.PI/2).translate(0,2*depth,0);
    if (plane==='zy') g.rotateY(-Math.PI/2).translate(2*depth,0,0);
    part(k,g,c,[0,0,0],undefined,pair);
  }

  // The slick, pinstripe, lip and recessed barrel share circular sections.
  const circle = (r,z,n) => seq(n+1,i=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n),z]);
  const tyre = [[.218,-.165],[.32,-.165],[.35,-.12],[.35,.12],
    [.344,.145],[.324,.162],[.307,.165],[.295,.165],[.246,.161]];
  skin(wheel,tyre.map(p=>circle(...p,28)),i=>i===6 ? P.yellow : rubber,{pair:false,loop:true});
  skin(wheel,[[.246,.161],[.226,.16],[.218,.122],[.218,-.165]].map(p=>circle(...p,28)),
    i=>[titanium,graphite,ink][i],{pair:false,flat:true});
  part(wheel,cyl(.205,.205,.024,18),mix(titanium,BLACK,.7),[0,0,.058],[Math.PI/2,0,0]);
  block(wheel,P.red,[-.154,0,.088],[.061,.184,.036]);
  for (let i=0;i<10;i++) {
    const angle = i*TAU/10;
    const spoke = new THREE.BoxGeometry(.187,.024,.027);
    const p = spoke.attributes.position;
    for(let j=0;j<p.count;j++) {
      const end = p.getX(j)>0;
      p.setXYZ(j,end ? .229:.042,p.getY(j)*(end ? .76:1.3)+(i%2?1:-1)*(end ? .046:.008),p.getZ(j)+(end ? .141:.112));
    }
    spoke.computeVertexNormals();
    spoke.rotateZ(angle);
    part(wheel,spoke,mix(steel,BLACK,.65),[0,0,0]);
  }
  part(wheel,cyl(.055,.071,.049,8),ink,[0,0,.119],[Math.PI/2,0,0]);
  part(wheel,cyl(.04,.04,.021,6),P.yellow,[0,0,.154],[Math.PI/2,0,0]);

  part(wheel,cyl(.021,.021,.005,6),ink,[0,0,.1625],[Math.PI/2,0,0]);

  // Include the vertical returns into the wheel wells in each side surface.
  function arch(x,n=14) {
    return [[x-.379,.13],...seq(n+1,i=>[x-.378*Math.cos(i*Math.PI/n),.35+.378*Math.sin(i*Math.PI/n)]),[x+.379,.13]];
  }
  function sample(keys,x) {
    let i=1;
    while (i<keys.length-1 && keys[i][0]<x) i++;
    const a=keys[i-1], b=keys[i];
    return a.slice(1).map((v,j)=>lerp(v,b[j+1],(x-a[0])/(b[0]-a[0])));
  }
  const nose = [
    [-2.255,.659,.6,.63],[-2.09,.67,.58,.64],[-1.76,.686,.54,.67],
    [-1.3,.727,.49,.69],[-.96,.75,.49,.698],[-.61,.73,.525,.694],
    [-.14,.695,.56,.66],[.31,.64,.55,.57],[.61,.565,.46,.46],
    [.89,.526,.345,.363],[1.19,.482,.27,.26],[1.59,.394,.22,.21],
    [1.92,.315,.215,.185],[2.18,.258,.26,.158],[2.316,.199,.318,.153]
  ];
  const spine = nose.map(([x,y,w,d],i)=>[
    [x,y,0],[x,y-.004,w*.41],[x,y-.017,w*.58],[x,y-.042,w*.77],
    [x,lerp(d,y,.52),w*.94],[x,d,w],[x,d-.038,w+.055],[x,i===0 ? .547 : .11,w+.046]
  ]);
  skin(proto,spine,(i,j)=> j>=5 ? carbon : (i>=7 && j===2 || i<7 && j===1) ? pearl : team,{seam:true});
  // The rear and forward fairings narrow into separate blades along the cockpit.
  const frontKeys = [
    [.62,.526,.84,.498,.53],[.86,.625,.903,.40,.45],[1.08,.726,.943,.29,.467],
    [1.26,.789,.95,.251,.487],[1.46,.805,.95,.226,.476],[1.66,.764,.95,.204,.46],
    [1.84,.67,.949,.195,.46],[2.005,.555,.945,.19,.47],[2.14,.428,.911,.17,.48],
    [2.22,.329,.868,.158,.449],[2.266,.229,.815,.151,.42]
  ];
  const rearKeys = [
    [-2.255,.67,.888,.625,.48],[-2.14,.697,.932,.62,.463],[-1.94,.759,.95,.598,.442],
    [-1.77,.807,.95,.566,.431],[-1.55,.838,.95,.554,.426],[-1.31,.801,.95,.578,.435],
    [-1.16,.762,.949,.61,.43],[-.98,.744,.939,.632,.429],[-.77,.718,.91,.647,.46],
    [-.56,.688,.842,.64,.49]
  ];
  function fairing(front) {
    const levels = front ? [[.62,.28],[.86,.197],...arch(1.45),[2.005,.13],[2.14,.13],[2.22,.13],[2.266,.136]]
      : [[-2.255,.255],[-2.14,.19],...arch(-1.55),[-.98,.186],[-.77,.273],[-.56,.38]];
    const rows = levels.map(([x,b])=>{
      const [y,w,d,z]=sample(front?frontKeys:rearKeys,x);
      const crown = w-.183, band = front ? .045+.12*Math.max(0,x-1.61) : .045+.15*Math.max(0,-x-1.51);
      return [[x,d,z-.065],[x,d+.015,z],[x,Math.max(d+.019,y-.103),Math.min(z+.071,crown-band-.025)],[x,y-.024,crown-band],
        [x,y,crown],[x,y-.004,w-.09],[x,y-.018,w-.039],[x,y-.046,w-.008],
        [x,lerp(y-.046,b,.56),w],[x,b,w],[x,b,.604]];
    });
    skin(proto,rows.map(r=>r.slice(0,10)),(i,j)=>{
      if (j===0) return carbon;
      if (j===3) return pearl;
      if (j===8 && (front ? i<2 : i>=18)) return carbon;
      return team;
    });
    skin(proto,rows.map(r=>r.slice(9)),ink,{flat:true});
    // Inner face below the cove, and the recessed channel floor.
    skin(proto,rows.map(r=>[[r[0][0],.106,r[0][2]],r[0]]),carbon);
    if(front) {
      skin(proto,rows.map(r=>[[r[0][0],.146,.17],[r[0][0],.146,r[0][2]]]),carbon);
      skin(proto,[rows.at(-1).slice(0,10),rows.at(-1).slice(0,10).map(([x,y,z])=>[x,.115,z])],team);
    }
  }
  fairing(true);
  fairing(false);
  const tip = spine.at(-1).slice(0,6);
  skin(proto,[tip,tip.map(([x,y,z])=>[2.341-.042*z,.113,z*1.16])],(i,j)=>j===2 ? pearl : team);
  plate(proto,carbon,[[-1.92,0],[2.375,0],[2.362,.377],[2.303,.773],[2.183,.946],
    [1.811,.947],[1.786,.604],[1.074,.604],[1.047,.948],[-1.165,.948],[-1.19,.607],[-1.92,.607]],.087,.046,'xz');
  // Splitter edge, stacked dive planes and the outer turning vanes.
  path(proto,P.accent,[[2.368,.093,0],[2.353,.093,.376],[2.3,.093,.77],[2.18,.093,.944],[1.91,.093,.944]],.012);
  for(const h of [.163,.234]) {
    skin(proto,[[[1.918,h+.095,.927],[1.928,h+.107,.943]],[[2.09,h+.015,.887],[2.12,h+.034,.942]],
      [[2.218,h-.019,.835],[2.224,h-.01,.911]]],carbon);
    path(proto,graphite,[[1.928,h+.107,.943],[2.12,h+.034,.942],[2.224,h-.01,.911]],.013);
  }
  // Undercut pontoons, planar decal panels and the scalloped intake behind each door.
  const pod = [
    [-1.17,.934,.71,.58,.907],[-1.02,.907,.72,.5,.831],[-.81,.871,.736,.407,.71],
    [-.62,.857,.739,.343,.693],[-.07,.857,.735,.343,.735],[.51,.857,.727,.343,.768],
    [.656,.836,.677,.317,.801],[.818,.79,.563,.233,.76],[1.07,.735,.42,.223,.67]
  ];
  skin(proto,pod.map(([x,w,y,b,s])=>[
    [x,y-.057,.41],[x,y-.037,.566],[x,y-.012,Math.min(w-.062,.699)],[x,y,w-.045],[x,y-.026,w],
    [x,b,w],[x,b-.033,w-.067],[x,Math.min(b-.057,.189),s],[x,.13,.925],[x,.108,.938]
  ]),(i,j)=>j===3||j===8 ? pearl : j>=5 ? (j===7 ? team : carbon) : team);
  plate(proto,carbon,[[-1.16,.111],[-1.13,.46],[-.914,.455],[-.628,.334],[-.153,.257],[.554,.215],[.86,.115]],.809,.012);
  plate(proto,pearl,[[-1.14,.126],[-1.1,.493],[-.995,.426],[-.884,.233],[.653,.135],[.61,.117]],.927,.013);
  plate(proto,team,[[-1.137,.132],[-1.116,.415],[-.965,.192],[-.053,.132]],.937,.012);
  plate(proto,carbon,[[-1.168,.106],[-1.131,.184],[-.721,.141],[.49,.117],[.732,.154],[1.065,.16],[1.065,.1]],.94,.018);
  block(proto,team,[-.056,.522,.859],[1.116,.355,.009],undefined,true);
  block(proto,graphite,[-.055,.705,.86],[1.12,.009,.01],undefined,true);

  // Swept screen edges: each station defines crown, belt, width and rake
  // (the fore/aft offset from the centre to the window sill).
  function canopy(k,stations,isGT) {
    const profile = isGT ? [[0,1],[.41,.992],[.7,.967],[.767,.93],[.824,.846],[.971,.24],[1,.105],[1.012,0]]
      : [[0,1],[.322,.982],[.558,.933],[.695,.851],[.817,.712],[.961,.34],[1,.12],[1.026,0]];
    const rows=stations.map(([x,y,b,w,rake])=>profile.map(([t,h])=>[x+rake*t*t,b+(y-b)*h,t*w]));
    const start = isGT?3:2, end = isGT?8:7;
    skin(k,rows,(i,j)=>{
      if (i===0 || i===rows.length-2) return team;
      if (j===6) return carbon;
      if (i<start) return isGT && j<=2 ? glass : team;
      if (i===start) return j<2 ? pearl : team;
      if (i<end) {
        if(j<3) return j===2 ? pearl : team;
        return j===3 || (isGT && i===5) ? carbon : glass;
      }
      if (i===end) return j<3 ? pearl : carbon;
      return j<=4 ? glass : carbon;
    },{seam:true});
    path(k,ink,rows.slice(1,-1).map(r=>r[6]),.016);
    const wiper = [rows.at(-2)[0],rows.at(-3)[1],rows.at(-4)[1],rows.at(-5)[1]]
      .map(([x,y,z],i)=>[x+.009,y+.009,z*(i===1 ? .86 : 1)]);
    path(k,ink,wiper,.017,.014,false);
    bar(k,graphite,rows.at(-2)[2],wiper[1],.013,.015,false);
  }
  canopy(proto,[
    [-1.49,.701,.561,.315,.19],[-1.14,.787,.595,.375,.18],[-.735,.913,.595,.438,.121],
    [-.572,.964,.603,.446,.14],[-.383,1.005,.609,.461,.097],[-.228,1.016,.617,.462,.031],
    [-.065,1.005,.608,.459,-.055],[.058,.979,.59,.457,-.132],[.112,.962,.584,.457,-.131],
    [.238,.906,.572,.446,-.166],[.405,.807,.547,.426,-.245],[.554,.702,.514,.393,-.316],
    [.697,.59,.48,.323,-.302],[.772,.514,.462,.258,-.282]
  ],false);
  const scoop=[[-1.53,.715,.695,.122],[-1.01,.89,.789,.152],[-.72,.996,.875,.162],
    [-.488,1.061,.943,.171],[-.253,1.08,.996,.16],[-.157,1.076,1.002,.148]];
  const scoopRows=scoop.map(([x,y,b,w])=>[[x,y,0],[x,y-.004,w*.66],[x,y-.021,w*.95],[x,b,w]]);
  skin(proto,scoopRows,(i,j)=>j===2?carbon:team,{seam:true});
  skin(proto,[scoopRows.at(-1),scoopRows.at(-1).map(([x,y,z])=>[x,1.002,z])],ink);
  plate(proto,team,[[-2.154,.638],[-2.123,.921],[-1.93,1.036],[-.66,1.02],[-.328,1.067],[-.631,.861],[-1.372,.652]],0,.035,'xy',false);
  plate(proto,pearl,[[-2.124,.924],[-1.928,1.042],[-.69,1.023],[-1.816,.975]],0,.041,'xy',false);
  plate(proto,carbon,[[-2.14,.684],[-2.126,.908],[-1.83,.965],[-1.31,.967]],0,.04,'xy',false);
  function mirrors(k,x,y,z,w) {
    bar(k,carbon,[x+.006,y-.132,z],[x-.036,y-.025,w-.021],.025,.032);
    part(k,box(.166,.079,.183,.026),team,[x,y,w],[0,.23,0],true);
    block(k,ink,[x-.079,y,w+.019],[.014,.057,.141],[0,.23,0],true);
    block(k,steel,[x-.087,y,w+.021],[.007,.043,.112],[0,.23,0],true);
  }
  mirrors(proto,.414,.828,.65,.843);

  // Inverted airfoil with a contrasting trailing edge and hooked pylons.
  function wing(k,isGT) {
    const x=isGT?-2.052:-2.161, y=isGT?1.136:.995, w=isGT ? .925:.932;
    const section=[[-.184,.035],[-.155,.021],[.004,-.017],[.124,-.023],[.172,-.014],
      [.171,-.035],[.115,-.055],[.009,-.052],[-.155,.005],[-.184,.019],[-.184,.035]];
    skin(k,[0,w*.59,w].map(z=>section.map(([u,v])=>[x+u,y+v+.014*(z/w)**2,z])),
      (i,j)=>j===0 ? pearl : j===1 && !isGT ? team : carbon,{reverse:true});
    const outline=isGT?[[-.229,.094],[.103,.094],[.19,.023],[.174,-.098],[-.152,-.134],[-.221,-.095]]
      : [[-.214,.077],[.121,.077],[.212,.014],[.176,-.102],[.017,-.16],[-.202,-.18]];
    plate(k,carbon,outline.map(([a,b])=>[x+a,y+b]),w,.026);
    plate(k,team,[[x-.204,y+.061],[x+.113,y+.061],[x+.176,y+.015],[x-.171,y-.076]],w+.014,.006);
    plate(k,pearl,[[x-.175,y-.09],[x+.127,y+.003],[x+.059,y-.045],[x-.169,y-.117]],w+.014,.006);
    const mount=isGT ? .416:.351;
    plate(k,carbon,[[x+.062,y-.024],[x+.05,y+.029],[x+.196,y+.039],[x+.244,y+.011],
      [x+.446,isGT ? .765:.637],[x+.295,isGT ? .753:.631],[x+.166,y-.014]],mount,.038);
    bar(k,steel,[x+.203,y+.016,mount+.018],[x+.358,isGT ? .837:.715,mount+.018],.012,.006);
  }
  wing(proto,false);

  // The valance frames twin venturi tunnels. The strakes run right up
  // to their exit, so they remain visible from the chase camera.
  function diffuser(k,isGT) {
    const x=isGT?-2.3:-2.375, h=isGT ? .241:.345, w=isGT ? .83:.897;
    const roof = [[x,h],[x+.2,h*.85],[x+.369,h*.64],[x+.55,.138],[x+.93,.076]];
    const rows = roof.map(([a,b],i)=>[[a,b,0],[a,b,.107],[a,b+.035,.24],[a,b+.035,.56],[a,b,i<2 ? w : .607]]);
    skin(k,rows,carbon);
    skin(k,rows.map(row=>row.map(([a,b,z])=>[a,b-.026,z])),graphite,{reverse:true});
    skin(k,[rows[0].map(([a,b,z])=>[a,b-.026,z]),rows[0]],graphite,{flat:true});
    for(const z of [.108,.306,.551,w-.01]) {
      const u = z>.12 && z<.56 ? .036 : 0;
      const run = z>.6 ? .395 : .85;
      plate(k,carbon,[[x+.01,h+u],[x+.196,h*.85+u],[x+run*.66,(z>.6 ? h*.76 : .144)+u],
        [x+run,.079],[x+.24,.054],[x+.01,.084]],z,.018);
      bar(k,graphite,[x+.009,.085,z],[x+.009,h+u,z],.009,.018);
    }
    block(k,ink,[x+.387,.157,0],[.06,.147,w*1.96]);
    bar(k,carbon,[x+.022,.085,w-.01],[x+.376,.068,w+.029],.033,.043);
  }
  function exhaust(k,x,y,z,r) {
    const hoops = [[r,x+.136],[r,x],[r*.779,x-.005],[r*.734,x+.055],[0,x+.056]];
    skin(k,hoops.map(([rad,u])=>seq(13,i=>[u,y+rad*Math.sin(TAU*i/12),z+rad*Math.cos(TAU*i/12)])),
      i=>[graphite,titanium,graphite,ink][i],{flat:true});
  }
  function rain(k,l,x,y) {
    block(k,ink,[x+.015,y,0],[.031,.134,.111]);
    for (let i=-2;i<=2;i++) block(l,red,[x-.004,y+.023*i,0],[.013,.016,.081]);
  }
  diffuser(proto,false);
  const tail=[
    [-2.236,.286,.876],[-2.237,.437,.896],[-2.238,.48,.901],[-2.252,.604,.903],
    [-2.281,.632,.885],[-2.254,.67,.874],[-2.102,.66,.884]
  ];
  skin(proto,tail.map(([x,y,w])=>[[x,y,0],[x,y,.32],[x,y+.008,w*.76],
    [x+.014,y,w-.039],[x+.048,y-.027,w],[x+.151,y-.046,w+.019]]),
    (i,j)=>[ink,graphite,ink,carbon,team,team][i],{flat:true});
  // Wrap the LED blades around the corner into the wheel spat.
  plate(proto,carbon,[[-2.253,.262],[-2.253,.619],[-2.16,.636],[-2.098,.612],[-2.094,.354],[-2.19,.27]],.895,.026);
  const blade=[[-2.268,.541,.138],[-2.27,.563,.536],[-2.269,.593,.813],
    [-2.251,.581,.873],[-2.262,.529,.903],[-2.265,.438,.908]];
  path(lampsRear,red,blade,.029,.027);
  path(lampsRear,red,[[-2.264,.508,.476],[-2.26,.534,.76],[-2.252,.518,.822],[-2.249,.477,.854]],.017);
  for (let i=0;i<3;i++) {
    const z=.52+i*.108;
    bar(proto,graphite,[-2.239,.399,z],[-2.241,.493,z+.048],.015,.022);
  }
  rain(proto,lampsRear,-2.289,.48);
  exhaust(proto,-2.324,.447,.283,.066);
  // Deck cooling slots and blade-like pressure relief louvres.
  for (const [keys,start,step,count] of [[frontKeys,1.181,.071,5],[rearKeys,-1.574,.075,5]]) {
    for(let i=0;i<count;i++){
      const x=start+i*step, y=sample(keys,x)[0], v=sample(keys,x+.055)[0];
      const row=(x,y)=>[[x,y+.006,.786],[x,y+.002,.861],[x-.009,y-.006,.9]];
      skin(proto,[row(x,y),row(x+.057,v)],ink);
      path(proto,graphite,row(x+.009,y+.009),.015);
    }
  }
  for(let i=0;i<5;i++){
    const x=-1.865+i*.09,y=sample(nose,x)[0];
    block(proto,carbon,[x,y-.003,.246],[.056,.02,.203],[.063,0,.107],true);
  }
  // A recessed headlight bucket on each crest, with stepped running lights.
  const lens = (x,t) => {
    const [y,w]=sample(frontKeys,x);
    return [x,y+.014-.02*t*t,w-.195+.149*t];
  };
  skin(proto,[1.853,2.004,2.14,2.184].map((x,i)=>[-1,0,1].map(t=>lens(x,t*[.66,1,.88,.6][i]))),ink);
  for(const x of [1.924,2.016,2.102]){
    const p=[-.48,.07,.6].map(t=>lens(x,t));
    path(lampsFront,ice,p,.026,.025);
  }
  path(lampsFront,WHITE,[1.887,2.005,2.14].map(x=>lens(x,.822)),.023);
  part(proto,ring(.035,.009,10),P.red,[2.328,.205,.149],[Math.PI/2,0,0]);
  bar(proto,red,[2.201,.205,.149],[2.303,.205,.149],.022,.019,false);
  block(proto,carbon,[2.272,.123,.568],[.086,.037,.43],undefined,true);

  block(proto,ink,[-2.194,.46,0],[.058,.356,1.752]);
  block(proto,ink,[2.26,.125,0],[.089,.041,.853]);
  for (const z of [.452,.565,.687,.798]) {
    bar(proto,carbon,[-2.25,.404,z],[-2.193,.253,z],.032,.028);
  }
  plate(proto,carbon,[[-2.374,.077],[-2.373,.357],[-2.256,.401],[-2.122,.267],[-1.958,.133],[-1.968,.076]],.889,.023);
  plate(proto,team,[[-2.365,.341],[-2.36,.367],[-2.248,.411],[-2.112,.235]],.905,.012);
  // The white side flash passes below the reserved number area.
  plate(proto,pearl,[[-.937,.457],[-.626,.345],[.512,.345],[.63,.377],[.419,.287],[-.766,.25]],.859,.007);
  plate(proto,carbon,[[-.968,.423],[-.684,.273],[.402,.288],[-.038,.214],[-.831,.218]],.861,.007);
  plate(proto,carbon,[[-2.224,.236],[-1.97,.172],[-1.94,.093],[-2.274,.094]],.912,.024);
  bar(proto,graphite,[-2.36,.345,.904],[-2.268,.376,.904],.011);
  path(proto,carbon,[[.788,.313,.787],[.664,.308,.838],[.511,.339,.864]],.018);

  // GT body. Keep a continuous shoulder from tail to bonnet. The inner
  // wheel arch edge moves independently of the shoulder line.
  const belt = [
    [-2.235,.769,.766,.887],[-2.146,.811,.818,.941],[-1.94,.829,.872,.984],
    [-1.62,.847,.906,1],[-1.3,.838,.898,.996],[-1.14,.821,.852,.978],
    [-.87,.786,.794,.925],[-.38,.748,.754,.9],[.255,.725,.733,.903],
    [.676,.705,.752,.916],[1.049,.662,.816,.963],[1.333,.624,.844,1],
    [1.567,.59,.816,1],[1.83,.545,.735,.992],[2.021,.5,.637,.968],
    [2.156,.462,.541,.917],[2.223,.433,.444,.836]
  ];
  const openings=[[-2.235,.217],[-2.146,.19],...arch(-1.55,10),[-.918,.126],[-.591,.126],
    [.124,.126],[.587,.126],[.901,.126],...arch(1.45,10),[2.021,.123],[2.156,.123],[2.223,.123]];
  const shell=openings.map(([x,b])=>{
    const [h,y,w]=sample(belt,x);
    const flare = Math.max(0,1-Math.abs(x+.08)/1.12);
    const sweep = Math.max(0,1-Math.abs(x+1.1)/1.8);
    return [[x,h,0],[x,h-.003,.109+.24*sweep],[x,h-.01,.205+.341*sweep],
      [x,h-.022+.079*Math.max(0,1-Math.abs(x-1.45)/.5),Math.min(w-.31,.551)],[x,y-.027,w-.287],[x,y,w-.176],[x,y-.014,w-.081],
      [x,y-.044,w-.025],[x,y-.083,w],[x,lerp(y-.083,b,.29+.41*flare),w-.013*flare],
      [x,lerp(y-.083,b,.51+.306*flare),w-.037*flare],[x,b,w-.069*flare],[x,b,.607]];
  });
  skin(gt,shell.map(r=>r.slice(0,12)),(i,j)=>{
    const x=openings[i][0];
    if (j===1) return pearl;
    if (j===9 && x>=-1.171 && x<.9) return pearl;
    if (j===10 && x>=-1.171 && x<1.07) return carbon;
    return team;
  },{seam:true});
  skin(gt,shell.map(r=>r.slice(11)),ink,{flat:true});
  skin(gt,[shell[0].slice(0,12).map(([x,y,z])=>[x,.184,z]),shell[0].slice(0,12)],carbon,{flat:true});
  skin(gt,[shell.at(-1).slice(0,12),shell.at(-1).slice(0,12).map(([x,y,z])=>[x,.102,z])],carbon,{flat:true});
  block(gt,carbon,[0,.103,0],[4.312,.061,1.226]);
  block(gt,carbon,[-.051,.106,.754],[2.21,.088,.351],undefined,true);
  plate(gt,team,[[-1.161,.098],[-1.166,.316],[-.974,.193],[.814,.145],[1.066,.217],[1.068,.099]],.924,.036);
  block(gt,carbon,[-.05,.089,.945],[2.229,.044,.037],undefined,true);
  canopy(gt,[
    [-1.848,.827,.698,.629,.047],[-1.578,.914,.721,.697,.106],[-1.241,1.09,.722,.741,.122],
    [-.943,1.218,.717,.756,.079],[-.824,1.242,.705,.766,.022],[-.593,1.25,.683,.769,-.013],
    [-.538,1.25,.681,.77,-.024],[-.208,1.236,.661,.769,-.104],[-.058,1.208,.658,.762,-.14],
    [.022,1.181,.656,.755,-.125],[.272,1.031,.65,.744,-.135],[.522,.86,.63,.746,-.146],
    [.766,.725,.609,.693,-.182],[.81,.652,.599,.617,-.188]
  ],true);
  mirrors(gt,.367,.89,.743,.89);
  wing(gt,true);
  diffuser(gt,true);
  // Rocker scallops, front arch outlets and flush door pulls.
  plate(gt,ink,[[.668,.232],[.943,.554],[1.047,.612],[1.039,.278]],.949,.009);
  plate(gt,pearl,[[.675,.23],[.978,.333],[1.054,.673],[1.063,.241]],.958,.01);
  block(gt,carbon,[-.632,.644,.913],[.167,.03,.018],undefined,true);
  for(let i=0;i<3;i++) {
    const x=1.212+i*.096,y=sample(belt,x)[1];
    block(gt,carbon,[x,y-.002,.809],[.056,.018,.183],[0,.15,0],true);
  }
  // Bonnet extractor ducts, set either side of the longitudinal stripe.
  // Interpolate the bonnet itself so the slats rise with the front wings.
  const bonnet = shell.map(row=>[row[0][0],row[2][1],row[2][2],row[3][1]]);
  for (const x of [.94,1.064,1.188,1.312]) {
    const blade = (dx,dy)=>[.328,.425,.522].map(z=>{
      const u=x+dx+(z-.425)*.18;
      const [a,b,c]=sample(bonnet,u);
      return [u,lerp(a,c,(z-b)/(.551-b))+dy,z];
    });
    skin(gt,[blade(-.057,.003),blade(.029,.012),blade(.045,.017),blade(.056,.001)],
      i=>i===1 ? graphite : ink,{flat:true});
  }
  // Splitter and a wide, recessed central grille between two brake ducts.
  plate(gt,carbon,[[1.827,0],[2.3,0],[2.282,.671],[2.194,.921],[2.048,.993],[1.841,.993]],.091,.051,'xz');
  plate(gt,ink,[[0,.129],[.419,.129],[.559,.407],[0,.402]],2.238,.026,'zy');
  plate(gt,team,[[.401,.12],[.486,.12],[.609,.366],[.883,.4],[.895,.461],[.524,.444]],2.225,.059,'zy');
  plate(gt,team,[[.816,.119],[.886,.369],[.917,.424],[.946,.248],[.927,.121]],2.164,.086,'zy');
  block(gt,team,[2.221,.425,0],[.083,.052,1.099]);
  for(let i=0;i<3;i++) {
    block(gt,graphite,[2.254,.179+i*.073,0],[.014,.012,.843+i*.062]);
    block(gt,ink,[2.21,.176+i*.068,.691],[.047,.037,.246],[0,.07,0],true);
  }
  const noseLights = [[1.928,.711,.839],[2.021,.652,.799],[2.156,.555,.688],[2.22,.465,.589]];
  skin(gt,noseLights.map(([x,y,z],i)=>[[x,y-.029,z-.121],[x,y,z],[x,y-.018,z+[.06,.122,.154,.184][i]]]),ink);
  path(gtLampsFront,ice,[[1.99,.663,.878],[2.094,.593,.83],[2.164,.537,.731],[2.203,.487,.526]],.033);
  path(gtLampsFront,WHITE,[[2.077,.613,.764],[2.13,.574,.667],[2.141,.549,.585]],.021);
  // High boot lip over a black panel, hooked lights and a low central rain lamp.
  plate(gt,team,[[0,.729],[.882,.724],[.815,.796],[0,.811]],-2.217,.119,'zy');
  block(gt,ink,[-2.235,.638,0],[.036,.191,1.729]);
  plate(gt,team,[[0,.47],[.517,.47],[.726,.376],[.899,.369],[.884,.603],[.789,.596],[.694,.549],[0,.558]],-2.234,.076,'zy');
  plate(gt,team,[[.776,.242],[.898,.22],[.913,.373],[.797,.436]],-2.194,.122,'zy');
  plate(gt,carbon,[[.136,.287],[.441,.282],[.538,.458],[.136,.454]],-2.24,.045,'zy');
  path(gtLampsRear,red,[[-2.264,.61,.244],[-2.266,.666,.436],[-2.27,.694,.844],
    [-2.27,.634,.807],[-2.267,.619,.581]],.034);
  for(const z of [.419,.496,.574]) bar(gtLampsRear,red,[-2.266,.596,z-.066],[-2.266,.64,z],.016,.023);
  rain(gt,gtLampsRear,-2.288,.378);
  exhaust(gt,-2.284,.371,.649,.071);

  for (const z of [.19,.267,.344,.421]) {
    bar(gt,graphite,[-2.268,.302,z],[-2.268,.439,z+.045],.014,.018);
  }
  plate(gt,pearl,[[.197,.735],[.331,.735],[.331,.81],[.197,.81]],-2.278,.005,'zy');
  skin(gt,[[[-2.278,.812,.197],[-2.278,.812,.331]],[[-2.145,.813,.21],[-2.145,.813,.349]]],pearl);

  return {
    proto: proto.done(), gt: gt.done(), wheel: wheel.done(),
    lampsFront: lampsFront.done(), lampsRear: lampsRear.done(),
    gtLampsFront: gtLampsFront.done(), gtLampsRear: gtLampsRear.done()
  };
}
