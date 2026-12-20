/* Flat cameras for the scoreboard views, perspective for the moving cameras. No ballots or candidate names enter the WebGL scene. */
window.createRacers = function (T, canvas, numbers) {
  'use strict';
  const { sin, cos, PI, abs, min, max } = Math;
  const tints = ['#124fdf','#ef1737'];

  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(),
    flat = new T.OrthographicCamera(-800, 800, 450, -450, 1, 5000),
    // At the rink centre both lenses frame exactly the same 1600 × 900 area.
    track = new T.PerspectiveCamera(2 * Math.atan(450 / 2400) * 180 / PI, 16 / 9, 1, 5000);
  flat.layers.enable(1);
  track.layers.enable(1);
  let camera = flat;
  camera.position.set(0, 465, 2400);
  camera.lookAt(0, 0, 0);
  const world = new T.Group();
  scene.add(world);
  const aim = new T.Vector3(),
    look = new T.Quaternion();
  function cameraRig(a) {
    camera = a.focal ? track : flat;
    const pitch = a.pitch,
      yaw = a.yaw;
    camera.position.set(2400 * sin(yaw) * cos(pitch), 2400 * sin(pitch), 2400 * cos(yaw) * cos(pitch));
    camera.lookAt(0, 0, 0);
    camera.rotateZ(a.roll);
    look.copy(camera.quaternion);
  }
  function pin(obj, x, y, depth) {
    // Back-project the skate anchor so the boots stay on the scoring marks.
    const k = camera === track ? 1 - depth / 2400 : 1;
    aim.set((x - 800) * k, (450 - y) * k, depth).applyQuaternion(look);
    obj.position.copy(aim);
  }
  scene.add(new T.HemisphereLight(0xeaf5ff, 0x83b8ea, 0.49));
  function light(c, i, pos) {
    const l = new T.DirectionalLight(c, i);
    l.position.set(...pos);
    scene.add(l);
  }
  light(0xfff2dd, 0.84, [-0.5, 1, 0.6]);
  light(0xc8f4ff, 1.05, [1, 0.4, -1]);
  light(0xbdd8ff, 0.21, [1, -0.2, 1]);
  const grey = 0x18325e,
    white = 0xf4fbff,
    materials = new Map();
  const group = (p) => {
    let o = new T.Group();
    p.add(o);
    return o;
  };

  function finish(color,surface='cloth') {
    const key=surface+color;
    if(materials.has(key))return materials.get(key);
    const steel=surface==='steel';
    const mat=new T.MeshPhongMaterial({
      color:new T.Color(color).convertSRGBToLinear(),
      shininess:steel?66:18, specular:steel?0x343434:0x030303,
    });
    materials.set(key,mat);
    return mat;
  }
  function shape(p, geo, color, xyz, s = [1, 1, 1]) {
    const o = new T.Mesh(geo, color.isMaterial ? color : finish(color));
    o.position.set(...xyz);
    o.scale.set(...s);
    p.add(o);
    return o;
  }
  const orb = new T.SphereGeometry(1, 40, 26),
    detail = new T.SphereGeometry(1, 15, 10),
    box = new T.BoxGeometry(1, 1, 1);
  const ball = (p, c, pos, size) =>
    shape(p, max(...size) < 23 ? detail : orb, c, pos, size);
  // Surface detail is baked once. Yarn loops, the election number and the blush
  // remain attached to the 3D body even in the low camera and the overhead.
  let seed = 221207;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }
  function fabric(draw, w=512,h=w) {
    const bitmap=document.createElement('canvas');
    bitmap.width=w;bitmap.height=h;
    draw(bitmap.getContext('2d'),w,h);
    const map=new T.CanvasTexture(bitmap);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=min(4,r.capabilities.getMaxAnisotropy());
    return map;
  }
  const fleece=fabric((c,w,h)=>{
    c.fillStyle='#828282'; c.fillRect(0,0,w,h);
    c.lineCap='round';
    for(let j=0;j<33500;j++) {
      const x=random()*w, y=random()*h, n=random()*6.28, a=2+random()*8;
      c.lineWidth=.65+random()*1.38;
      c.strokeStyle=random()>.49?'#ffffff69':'#211b284d';
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+cos(n+1)*a,y+sin(n+1)*a,x+cos(n)*a,y+sin(n)*a);
      c.stroke();
    }
  });
  const rib=fabric((c,w,h)=>{
    c.fillStyle='#313131';c.fillRect(0,0,w,h);
    c.lineCap='round';
    c.scale(w/256,h/256);
    for(let j=-1;j<=8;j++)for(let i=-1;i<=8;i++)for(const s of [-1,1]){
      c.save(); c.translate(i*32+16,j*32); c.scale(s,1);
      for (const [width,col] of [[15,'#202020'],[13,'#4e4e4e'],[11,'#aaa'],[7,'#c6c6c6'],[3,'#ddd']]){
        c.lineWidth=width; c.strokeStyle=col; c.beginPath();
        c.moveTo(12,-3);c.bezierCurveTo(11,11,5,14,3,26); c.stroke();
      }
      for(let k=0;k<10;k++){
        c.lineWidth=1; c.strokeStyle=k%2?'#230d1850':'#fff6'; c.beginPath();
        c.moveTo(5+k,1); c.quadraticCurveTo(4+k+4*random(),9, k,23+3*random()); c.stroke();
      }
      c.restore();
    }
  });
  function wool(color,type,repeat=[2,1]) {
    const key=type+color+repeat;
    if(materials.has(key))return materials.get(key);
    const m=new T.MeshPhongMaterial({color:new T.Color(color).convertSRGBToLinear(),specular:0x030303,shininess:9});
    m.customProgramCacheKey=()=>key;
    m.onBeforeCompile=shader=>{
      shader.uniforms.grain={value:type==='knit'?rib:fleece};
      shader.vertexShader='varying vec3 localDir; varying vec2 st;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalDir=position; st=uv;');
      shader.fragmentShader='uniform sampler2D grain; varying vec3 localDir; varying vec2 st;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
        vec3 eyeRay = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        float edge = pow(1.-clamp(dot(normal,eyeRay),0.,1.),2.2);
        float fuzz = texture2D(grain, st * vec2(${repeat.map(x=>x.toFixed(2)).join(',')})).r;
        vec3 key = normalize(vec3(-.7, .84, .25));
        float side = max(dot(normal,key),0.);
        float back = max(dot(normal,normalize(vec3(.7,.4,-.13))),0.);
        float rim = smoothstep(.24,.85,1.-dot(eyeRay,normal))*(.45+fuzz);
        vec3 light = outgoingLight*.61 + diffuseColor.rgb*(.08+.15*side);
        light += (vec3(.38,.54,1.)*side+vec3(1.,.57,.28)*back)*rim;
        light += edge*vec3(.4,.35,.27);
        ${type==='face'?`
          float blush=length((vec2(abs(localDir.x),localDir.y)-vec2(.548,-.235))*vec2(3.53,5.4));
          float cheek=(1.-smoothstep(.16,1.17,blush))*smoothstep(.1,.6,localDir.z);
          light=mix(light,vec3(1.,.265,.236),cheek*.74);
          light*=mix(vec3(.82,.69,.67),vec3(1.),smoothstep(-.78,-.01,localDir.y));
        `:''}
        light *= ${type==='knit'?'.33 + .95*fuzz':'.78 + .33*fuzz'};
        gl_FragColor=vec4(light,1.); `);
    };
    materials.set(key,m);
    return m;
  }
  // Short curved tufts. All fibres of one part share one draw call. There
  // are no transparent shell layers to sort when the two skaters cross.
  const coats=new Map();
  function fluff(owner, color, count, length, maskFace=false) {
    const key=count+'/'+length;
    if(!coats.has(key)){
      const pos=[], normals=[], shades=[];
      for(let j=0;j<count;j++) {
        const y=2*random()-1, a=random()*2*PI, w=Math.sqrt(1-y*y);
        const x=w*cos(a), z=w*sin(a);
        if(maskFace && z>.57 && abs(x)<.83 && y<.42 && y>-.51 && random()<.94)continue;
        const q=6.283*random(), len=length*(.45+random()*.7);
        const ca=cos(a), sa=sin(a), dx=-sa*cos(q)-y*ca*sin(q), dy=w*sin(q), dz=ca*cos(q)-y*sa*sin(q);
        const wx=-sa*sin(q)+y*ca*cos(q), wy=-w*cos(q), wz=ca*sin(q)+y*sa*cos(q);
        const thick=len*(.132+.13*random()), shade=.57+.4*random();
        const put=(r,d,s,k)=>{
          pos.push(r*x+len*d*dx+thick*s*wx,r*y+len*d*dy+thick*s*wy,r*z+len*d*dz+thick*s*wz);
          normals.push(x,y,z);shades.push(shade*k);
        };
        put(.994,0,-1,.65);put(.994,0,1,.73);put(1+len*.72,.5,0,1);
        put(1+len*.54,.36,-.53,.94);put(1+len*.54,.36,.53,.93);put(1+len*.86,1,.82,1.27);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      geo.setAttribute('shade',new T.Float32BufferAttribute(shades,1));
      coats.set(key,geo);
    }
    const id='pile'+color;
    if(!materials.has(id))materials.set(id,new T.ShaderMaterial({
      uniforms:{dye:{value:new T.Color(color).convertSRGBToLinear()}},side:T.DoubleSide,
      vertexShader:`
        attribute float shade; varying vec3 c; uniform vec3 dye;
        void main(){
          vec3 n=normalize(normalMatrix*normal);
          float key=max(0.,dot(n,normalize(vec3(-.48,.8,.68))));
          float rim=pow(1.-abs(n.z),2.);
          float back=max(n.x*.7+n.y*.5,0.);
          c=dye*(vec3(.5,.46,.55)+vec3(.7,.65,.58)*key)*shade;
          c+=rim*(.29+max(n.y,0.))*(vec3(.58,.72,1.)+vec3(1.5,.64,.18)*back);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 c;
        void main(){gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
        }`
    }));
    const tuft=shape(owner,coats.get(key),materials.get(id),[0,0,0]);
    tuft.layers.set(1);
    return tuft;
  }
  function puff(p,pos,scale,paint,count,depth,face=false) {
    const o=ball(p,wool(paint,face?'face':'pile',face?[1.9,1.1]:[1,.6]),pos,scale);
    fluff(o,paint,count,depth,face);
    return o;
  }
  const snow=0xfff9f6, ink=0x281724, tread=finish(0x14213a,'steel'),blade=finish(0xc7e3f6,'steel');
  const goldLight = new T.MeshBasicMaterial({color:0xffeca0});
  const halo=fabric((g,w,h)=>{
    const a=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    for(const [u,c] of [[0,'#fffdefff'],[.19,'#ffcf80da'],[.4,'#ff9c3445'],[1,'#ff8c1300']])a.addColorStop(u,c);
    g.fillStyle=a;g.fillRect(0,0,w,h);
  },128);
  // A four-point lantern on a resilient filament. Extend the deflection
  // after a push, then let the elastic tip settle on the next glide.
  function lantern(head,i) {
    const tip=group(head);
    const s=new T.Shape();
    s.moveTo(0,13);
    for(let n=0;n<4;n++) {
      const x=sin(PI*n/2),y=cos(PI*n/2);
      s.bezierCurveTo(2.8*y+12*x,-2.8*x+12*y,2.5*y+4*x,-2.5*x+4*y,5*y+3.2*x,-5*x+3.2*y);
      s.bezierCurveTo(9*y+1.7*x,-9*x+1.7*y,12*y+1.6*x,-12*x+1.6*y,13*y,-13*x);
    }
    s.closePath();
    const amberStar = new T.MeshBasicMaterial({color:0xffcb66});
    const core=shape(tip,new T.ShapeGeometry(s),amberStar,[0,0,3.35]);
    core.scale.setScalar(.96);
    const glint=shape(tip,new T.ShapeGeometry(s),goldLight,[0,0,3.55]);
    glint.scale.setScalar(.78);
    const gem=shape(tip,new T.ExtrudeGeometry(s,{steps:1,depth:2,bevelEnabled:true,bevelSegments:5,bevelSize:1.54,bevelThickness:2.1}),goldLight,[0,0,-1]);
    const light=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.8}));
    tip.add(light);
    const path=new T.BufferGeometry();
    const xyz=new Float32Array(23*3);
    path.setAttribute('position',new T.BufferAttribute(xyz,3));
    const thread=new T.Line(path,new T.LineBasicMaterial({color:0xffedc6}));
    const sparkles=new T.Points(path,new T.PointsMaterial({color:0xffdc99, size:1.57, sizeAttenuation:false}));
    head.add(sparkles);sparkles.frustumCulled=false;
    head.add(thread);thread.frustumCulled=false;
    const bead=ball(head,goldLight,[0,0,0],[1,1,1]);
    return (t,phase,speed,spark,hero,heading,closing)=>{
      const dir=i?-1:1;
      const wave=sin(t*3.9+i*2.4);
      sparkles.material.size=1.4+2.9*spark;
      const shift=dir*(closing?-13:21)+wave*5-sin(heading)*speed*13;
      const height=66+2.7*wave+spark*4-(hero?4:0);
      for(let k=0;k<=22;k++){
        const u=k/22;
        xyz[3*k]=shift*u*u-dir*(closing?10:21)*sin(PI*u)**2+speed*3*sin(phase-u*3)*u;
        xyz[3*k+1]=39+(height-39)*u+2*sin(u*PI*2);
        xyz[3*k+2]=6+7*sin(PI*u);
      }
      path.attributes.position.needsUpdate=true;
      bead.position.fromArray(xyz,Math.floor((t*.95+i*.5)%1*22)*3);
      tip.position.fromArray(xyz,66);
      core.rotation.z=glint.rotation.z=gem.rotation.z=.29*wave+.28*speed+spark*.46;
      tip.rotation.y=-.86*heading;
      tip.scale.setScalar(.94+.068*wave+.54*spark+.12*hero);
      light.position.z=-3;light.scale.setScalar(92+45*spark);
    };
  }
  function stitch(p,points,width,color) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return shape(p,new T.TubeGeometry(path,28,width,9,false),color,[0,0,0]);
  }
  const knitShape=new T.LatheGeometry([[22,31],[31,32],[38,35],[41,39],[43,44],[44,49],[44.5,56],[44,61],[42,67],[38,72],[31,76],[22,78]]
    .map(([x,y])=>new T.Vector2(x,y)),72);
  function bib(body,n) {
    const number=fabric((g,w,h)=>{
      g.fillStyle='white'; g.textAlign='center';g.textBaseline='middle';
      g.font='italic 1000 190px Arial';g.lineWidth=5;g.strokeStyle='white';g.strokeText(String(n),121,139,223);g.fillText(String(n),121,139,223);
    },256);
    const patch=new T.CylinderGeometry(45.4,45.4,41,32,1,true,-.47,.94);
    return shape(body,patch,new T.MeshBasicMaterial({map:number,transparent:true,depthWrite:false}),[0,54,0],[1,1,.92]);
  }
  function grin(head) {
    const mouth=group(head);
    mouth.position.set(0,-11,43.5);
    mouth.rotation.x=.26;
    const path=new T.Shape();
    path.moveTo(-9,3);path.bezierCurveTo(-6,1,-3,1,0,3.4);
    path.bezierCurveTo(3,1,6,1,9,3);path.bezierCurveTo(7,-11,-7,-11,-9,3);
    const face=shape(mouth,new T.ShapeGeometry(path),new T.MeshBasicMaterial({color:0x622632,side:T.DoubleSide}),[0,0,0]);
    const lip=stitch(mouth,[[-9,3,.1],[-5,1.7,.3],[0,3.4,.65],[5,1.7,.3],[9,3,.1]],.85,ink);
    const tongue=ball(mouth,0xfa948b,[.5,-4.5,.32],[5.15,2.45,.35]);
    return (effort,joy,surprise)=>{
      const h=.16+effort*.68+joy*.86+surprise*.7;
      mouth.scale.set(1+joy*.12-.46*surprise,min(1.16,h),1);
      face.visible=h>.32; tongue.visible=h>.51;
      lip.scale.y=h>.32?1:2.7;
    };
  }
  function spirit(i) {
    const col=tints[i], base=group(world),body=group(base),arms=[],feet=[],eyes=[];
    const inward=i?-1:1;
    const knit=wool(col,'knit',[5.5,.51]);
    const ribbon=group(body), medal=group(ribbon);
    const bronze=new T.MeshStandardMaterial({color:0xffb338,roughness:.27,metalness:.28});
    const holder=group(world);
    shape(holder,new T.CylinderGeometry(95,103,16,72),0x0b2350,[0,-9,0]);
    shape(holder,new T.CylinderGeometry(96,96,2.8,72),bronze,[0,-1.25,0]);
    shape(holder,new T.CylinderGeometry(103,103,1.9,72),goldLight,[0,-14,0]);
    for(const s of [-1,1])stitch(ribbon,[[s*22,72,31],[s*16,64,40],[s*3,45,44]],2.6,0xffca53);
    medal.position.set(0,47,45);
    const coin=shape(medal,new T.CylinderGeometry(13,13,4,40),bronze,[0,0,0]);
    coin.rotation.x=PI/2;
    shape(medal,new T.TorusGeometry(11.8,1.3,8,46),goldLight,[0,0,2]);
    const emblem=new T.Shape();
    for(let k=0;k<10;k++){const a=k*PI/5,l=k%2?4.6:9.7;emblem[k?'lineTo':'moveTo'](l*sin(a),l*cos(a));}
    shape(medal,new T.ShapeGeometry(emblem),0x7f350a,[0,0,2.1]);
    puff(body,[0,39,0],[36,23,33],snow,1600,.081);
    shape(body,knitShape,knit,[0,0,0],[1,1,.92]);
    for(const y of [37,68]){
      const welt=shape(body,new T.TorusGeometry(y===38?37:38,4.05,14,70),wool(col,'knit',[6,.5]),[0,y,0],[1,.92,1]);
      welt.rotation.x=PI/2;
    }
    const badge=bib(body,numbers[i]);
    for(const s of [-1,1]){
      const arm=group(body);
      arm.position.set(s*36,65,1);
      puff(arm,[0,-17.5,0],[12.3,21,13.5],snow,950,.12);
      arms.push([arm,s]);
      const shoe=group(base);
      feet.push([shoe,s]);
      puff(shoe,[0,25,0],[12.8,13,14.8],snow,405,.11);
      ball(shoe,tread,[0,13,4],[12,9.5,18.9]);
      ball(shoe,grey,[0,8.5,6],[11,2.9,19]);
      for (const z of [-6,19])shape(shoe,box,blade,[0,5,z],[3,6,5]);
      shape(shoe,box,blade,[0,1.9,6],[2.6,2.7,55]);
      ball(shoe,blade,[0,3,33],[1.3,2.35,3.6]);
      for(const z of [12,17])ball(shoe,0xdce3ec,[0,21-(z-12)*.39,z],[7,.93,1.22]).rotation.y=z===12?.15:-.15;
    }
    const head=group(body);
    puff(head,[0,0,0],[49,40,44],snow,10200,.066,true);
    // A small tuft under the star.
    for(const s of [-1,1]){
      const tuft=ball(head,wool(snow,'pile'),[s*3,39,4],[5,7,4]);
      tuft.rotation.z=s*.82;
    }
    const star=lantern(head,i);
    const band=[];
    for(let k=0;k<19;k++){const angle=PI*k/18;band.push([cos(angle)*49,sin(angle)*41-1,-6]);}
    stitch(head,band,3.85,col);
    for(const s of [-1,1]){
      puff(head,[s*47,-2,0],[14,22,21.5],col,2900,.128);
      // Embroidered shield / shooting-star pins on the ear warmers.
      const pin=group(head);
      pin.position.set(s*54,-1,18.4);pin.rotation.y=s*.69;
      const points=i?5:6;
      const shapePath=[];
      for(let j=0;j<2*points;j++){
        const r=j%2 ? (i?3.4:4.9) : 9;
        shapePath.push([r*sin(j*PI/points),r*cos(j*PI/points),0]);
      }
      stitch(pin,[...shapePath,shapePath[0]],1.2,i?0xffdf83:0xbafaff);
      ball(pin,white,[0,0,.16],[2.15,2.15,1.08]);
      const eye=group(head);
      eye.position.set(s*17,-1,41.54);
      eye.rotation.y=s*.33;
      ball(eye,ink,[0,0,0],[3.32,6.4,1.95]);
      ball(eye,white,[-.85,2,1.88],[.81,1.08,.25]);
      const happy=stitch(head,[[s*17-6,-2,0],[s*17-.5,2.25,0],[s*17+6,-2,0]],1.6,ink);
      happy.position.set(s*17*(1-cos(.34)),0,41.9+17*sin(.34));
      happy.rotation.y=s*.34;
      const brow=ball(head,ink,[s*16,6,41.55],[8.8,1.23,1.48]);
      brow.rotation.y=s*.35;
      eyes.push({s,eye,happy,brow});
    }
    const mouth=grin(head);
    const shadeCanvas = document.createElement('canvas');
    shadeCanvas.width = shadeCanvas.height = 100;
    let ctx = shadeCanvas.getContext('2d'),
      g = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
    g.addColorStop(0, 'rgba(0,20,50,.66)');
    g.addColorStop(0.6, 'rgba(0,36,88,.28)');
    g.addColorStop(1, 'rgba(0,70,142,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 100, 100);
    const shade = shape(
      world,
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeCanvas), transparent: true, depthWrite: false }),
      [0, 0, 0]
    );

    return function (d, t, rig) {
      const { x, y, size, pace, winner, energy, phase: u } = d;
      const wave = sin(u),
        swing = cos(u),
        glide = wave * wave,
        strength = rig.power * pace;
      base.visible = shade.visible = size > 0.025;
      holder.visible = !!winner;
      if (!base.visible) return;
      const hop = rig.age - 0.45;
      const jump = winner ? max(0, 1 - ((hop - 0.33) / 0.33) ** 2) : 0;
      const bend = winner ? max(0, 1 - abs(hop + 0.1) / 0.12) + 0.68 * max(0, 1 - abs(hop - 0.73) / 0.14) : 0;
      const closing = rig.curtain != null && rig.shot === 'front' && !winner && !pace;
      const lookIn = rig.faceOff || rig.verify || rig.ceremonyFocus;

      const peek = lookIn ? min(1, max(0, ((rig.time||0) - .13 - i*.19)*3.6)) : 0;
      const five = rig.five || 0;
      const tap = closing ? max(0,1-abs(rig.curtain-1.29)/.19) : 0;
      const idle = !closing && rig.waiting ? rig.age % 10 : 0;
      const waveAt = closing ? rig.curtain - 3.88 : idle - (i ? 4.2 : .7);
      const hello = max(0, min(1, waveAt * 2, ((closing ? 2.5 : 3) - waveAt) * 2));
      const bowAt = closing ? (rig.curtain - 2.28) / 1.54 : (idle - 7.8) / 1.8;
      const bow = bowAt > 0 && bowAt < 1 ? sin(PI * bowAt) ** 2 : 0;
      // A chase close-up alone never signals a pass. Both react at the
      // crossing, then only the skater who pulled ahead gives an arm pump.
      const move=rig.trick?.moves[i];
      const air=move?.air || 0, cast=move?.cast || 0;
      const pass = pace && rig.passing && (rig.leader === 0 || rig.leader === 1);
      const drive = pass ? rig.drive : 0;
      const release = pass ? min(1, max(0, (rig.age - .86) / .29)) : 0;
      const surprise = drive * (1 - release);
      const delight = rig.leader === i ? drive * release : 0;
      const cheer = winner ? min(1, max(0, hop * 4 + .5)) : 0;
      const joy = max(bow, delight, cheer, hello * .5, five*.95, rig.faceOff ? .26*peek:0);
      const smile = (air>.78 && !move.spin) || five > .8 || bow > .56 || delight > .64 ||
        (winner && ((rig.age > .46 && rig.age < 2.75) || rig.age % 5 > 4.1));
      const effort = rig.shot === 'chase' || rig.duel ? 1.1 : .83;
      const focus = (rig.faceOff ? 1 : min(1, strength * effort)) * (1 - surprise - delight);
      const rest = !pace && !rig.waiting && !winner && !closing;
      const inhale = sin(t * (rest ? 2.1 : 3.1) + i * 1.8);
      const breath = pace ? .009 * glide + .01 * sin(t * 4.6 + i) : (rest ? .011 : .016) * inhale;
      const lean = rig.bank + (i ? -0.018 : 0.018),
        face = rig.face;
      const bob = winner ? 1.7 * sin(3 * t) : pace * (1.15 - glide * 3.2);
      const transfer = sin(u - .34) * strength;
      const skate=inBowl && d.skate;
      if(d.podium){
        base.position.copy(d.podium.pos);
        base.position.y+=.19*jump+.115*five;
        shade.visible=false;
      } else if(skate){
        base.position.copy(skate.pos);
        shade.visible=false;
      } else pin(base, x, y - (jump * 16 + five*10) * size, rig.focal ? rig.positions[i].depth : i * 12);
      base.rotation.order = 'YXZ';
      base.rotation.y = winner ? 0.04 * sin(t * 3) : face + wave * 0.082 * strength;
      base.scale.setScalar(inBowl ? .01 : size);
      body.scale.y = 1 + breath - bend * .075 + jump * .025 + .034 * surprise;
      body.scale.x = 1 - breath * .48 + bend * .04 - .025 * surprise;
      head.position.y = 100 + 1.3 * cos(u + .65) * strength + 67 * breath + 3 * surprise;
      pin(shade, x, y + 1, winner ? 52 : -285);
      shade.quaternion.copy(look);
      const shadow = rig.focal ? size * (rig.focal + 285) / (rig.focal - rig.positions[i].depth) : size;
      shade.scale.set((143 - 46 * jump) * shadow, (23 + 22 * rig.pitch) * shadow, 1);
      if (winner) {
        if(d.podium) holder.position.copy(d.podium.pos);
        else pin(holder,x,y,-3);
        holder.scale.setScalar(d.podium ? .01 : size);
        if(d.podium) holder.scale.y *= d.podium.lift;
        holder.rotation.y = 0.18 * t;
      }
      ribbon.visible = !!winner;
      badge.visible = !winner;
      medal.rotation.y = sin(t * 3.7) * 0.2;
      body.position.set(lean * 7 + transfer * 8, bob, 0);
      body.rotation.z = winner ? 0.055 * sin(t * 4.3) : lean + .112 * transfer - energy * .04;
      body.rotation.y = winner ? 0 : -.075 * swing * strength;
      body.rotation.x = winner ? 0 : 0.045 + 0.145 * strength + energy * 0.075 + 0.09 * abs(lean) * strength;

      const glance=lookIn ? inward*peek : inward*max(0,sin(t*1.72-i*.8))**6;
      const gaze=1.8*glance*(1-drive)-1.3*surprise+inward*cast*.77;
      const blink=(t+i*1.55)%4.14;
      const lid=blink>3.98&&!jump ? max(.07,abs(blink-4.06)/.08) : 1;
      for(const {s,eye,happy,brow} of eyes){
        eye.visible=!smile;happy.visible=smile;
        eye.position.x=s*17+gaze;
        eye.position.z=41.7-s*gaze*.37;
        eye.scale.set(1+.26*surprise,lid*(1-.15*focus+.1*surprise-.13*joy),1);
        brow.visible=focus>.14;
        brow.rotation.z=s*(.23+.19*focus);
        brow.scale.y=1.17*focus;
      }
      mouth(focus,joy,surprise);
      const turn = (pace ? .11 : .22) * glance * (1 - drive) - .22 * drive;
      head.rotation.y = winner ? rig.yaw + .08 * sin(t * 2.3)
        : -.33 * (face - rig.yaw) + (rest ? 0 : .06 * cos(u * .5)) + turn;
      head.rotation.x = -rig.pitch * .72 - body.rotation.x * .5 - .042 + (rest ? .015 * inhale : .025 * cos(u * 2));
      head.rotation.z = winner ? .095 * sin(t * 3) : -lean * .34 - transfer * .055 - .12 * delight;
      head.rotation.x -= focus * .045 + .12 * surprise;
      body.rotation.x -= .115 * surprise + .08 * delight;
      if (lookIn) {
        head.rotation.y += inward*peek*(rig.faceOff?.25:.19);
        head.rotation.z += inward*peek*(rig.faceOff?.044:.045);
        if (rig.faceOff) {
          const dip = Math.exp(-(((rig.time-.69-i*.17)/.165)**2));
          head.rotation.x += dip*.132;
        }
        if (rig.ceremonyFocus) head.rotation.x -= .096*peek;
      }
      if (closing) {
        head.rotation.y += inward*.39*five;
        body.rotation.z -= inward*.036*five;
        head.rotation.z += inward*.1*five;
        body.position.y += tap*2.7;
      }
      if(rig.verify || rig.ceremonyFocus){
        const breath=sin(t*2.67+i*.94);
        body.position.y+=1.2*breath;
        head.rotation.z+=inward*(.06+.045*breath);
        head.rotation.y+=inward*.15;
      }
      if (rig.waiting || closing) {
        head.rotation.z += (i ? 1 : -1) * .14*hello;
        head.rotation.x += .16*bow;
        body.rotation.x += .31*bow;
        body.rotation.z += (i ? 1 : -1) * .065*hello;
      }
      for (let [arm, s] of arms) {
        arm.position.set(s*36,65,1);arm.scale.y=1;
        arm.rotation.order = 'ZXY';
        arm.rotation.z =
          s *
            (winner
              ? 0.38 + cheer * (1.88 + 0.45 * sin(t * (s > 0 ? 6.4 : 4.9) + s * 0.45))
              : 0.67 + 0.52 * strength + 0.4 * abs(lean)) +
          0.27 * lean;
        if (!winner) arm.rotation.z += s * (breath * 3 + .46 * surprise + (s < 0 ? 1.31 : .31) * delight);
        if (hello && s === (i ? 1 : -1)) arm.rotation.z += s*hello*(1.82+.34*sin(9*waveAt));
        arm.rotation.x = winner ? -.38 : -.27 + strength * (1.32 * swing * s - .12);
        if (s < 0) arm.rotation.x *= 1 - delight;
        if (closing && s===inward) {
          arm.rotation.z += (s*(1.86+.05*tap)-arm.rotation.z)*five;
          arm.rotation.x = arm.rotation.x*(1-five)-.53*five;
          arm.position.z = five*24;
          arm.scale.y = 1+.26*five;
        }
      }
      if(d.podium){
        base.rotation.y=.59*d.podium.yaw+.045*sin(t*3.);
        head.rotation.y+=winner?-.54*d.podium.yaw:0;
        medal.rotation.z=.08*sin(t*4.1)+.32*jump;
        ribbon.rotation.x=.041*sin(t*3.4);
      }
      if(!d.podium){medal.rotation.z=0;ribbon.rotation.x=0;}
      if(skate) {
        // The torso leans into the bend. The head stays level and turns
        // toward the other lane only on the double close-up.
        base.rotation.y=skate.heading+.047*wave;
        body.rotation.z=.168+transfer*.139+.085*drive;
        body.rotation.x=.208+.084*glide+.073*drive-.14*surprise;
        body.rotation.y=-.122*swing*strength+.09*skate.side;
        body.position.x=8*transfer+3*sin(u*2+.32);
        body.position.y=-2.9+2.82*sin(u*2-.6)-2.12*drive;
        body.position.z=-6;
        head.rotation.x= -.73*body.rotation.x-.29*skate.pitch+.031*sin(u*2-.18)-.077*surprise;
        head.rotation.z=-.56*body.rotation.z+.025*cos(u-.42);
        head.rotation.y=.51*skate.side+.065*sin(u-.23)+.11*glance;
        if(rig.faceOff)head.rotation.y+=inward*.33*peek;
        // On the full push one arm tucks behind the back while the
        // opposite one reaches forward. Acceleration opens the elbows.
        for(const [arm,side] of arms){
          const driveArm=cos(u-.39)*side;
          arm.rotation.x=-.26+driveArm*(1.19+.31*drive);
          arm.rotation.z=side*(.68+.26*abs(driveArm)+.17*drive);
          arm.position.y=64+2.4*driveArm;
          if(delight && side===-1)arm.rotation.z-=delight*1.44;
        }
      }
      if(rig.lunge){
        const k=rig.lunge;
        body.rotation.x+=.39*k;
        body.rotation.z*=1-.86*k;
        head.rotation.x-=.29*k;
        body.position.y-=5.6*k;
        for(const [arm,side] of arms) {
          arm.rotation.x+=((side===inward ? -1.26 : 1.38)-arm.rotation.x)*k;
          arm.rotation.z*=1-.62*k;
        }
      }
      if(move) {
        const {rotation,crouch,dash,spin}=move;
        const wind=move.brace ? 2*move.brace-cast : cast*(1-2*Math.min(1,Math.max(0,(rig.trick.u-.3)/.22)));
        // The guard gathers both hands, the comet throws its free arm back.
        const brace=move.brace;
        if(rig.trick.kind==='clash' && rig.trick.u<1.16){
          // A planted shoulder versus a running windup; equal recoil.
          body.rotation.y+=inward*(i?.35:-.18)*brace;
          head.rotation.z+=inward*(i?-.21:.096)*brace;
          body.rotation.x+=.115*rig.trick.contact;
        }
        body.rotation.x+=brace*(i ? .16 : .08);
        head.rotation.x-=brace*(i ? .12 : .05);
        head.rotation.y-=brace*inward*.17;
        const tuck=spin?air:0;
        const open=air-tuck;
        const reach=1-.94*Math.max(air,cast,crouch);
        base.rotation.y+=rotation;
        body.position.y-=7.1*crouch;
        body.scale.y*=1-.085*crouch+.045*air;
        body.rotation.x+=.20*crouch-.155*air+.16*dash;
        body.rotation.y-=inward*.31*wind;
        body.rotation.z=body.rotation.z*reach+inward*(.124*open-.103*cast);
        head.rotation.y+=.22*inward*cast;
        head.rotation.z*=reach;
        head.rotation.x+=.09*crouch-.091*open;
        for(const [arm,side] of arms) {
          const forward=side===inward;
          const thrust=forward ? cast : 0;
          arm.rotation.x=arm.rotation.x*reach-.21*air-.38*thrust;
          arm.rotation.z=arm.rotation.z*reach+side*(.28*tuck+
            (forward?1.58+.43*wind:1.1)*cast+(forward?2.31:1.59)*open+.39*crouch);
          arm.scale.y=1+.26*thrust;
          arm.position.z+=11*thrust;
          if(!forward) {
            arm.rotation.z+=side*brace*(i ? .86 : -.75);
            arm.rotation.x+=brace*(i ? .73 : -1.08);
          }
        }
      }
      for (let [shoe, s] of feet) {
        if(skate) {
          // Alternating 58% ice contact gives a two-blade transfer.
          const ph=u+(s<0?PI:0);
          const cycle=((ph/(PI*2)+.16)%1+1)%1;
          const on=cycle<=.58, q=on?cycle/.58:(cycle-.58)/.42;
          const sweep=.5-.5*cos(q*PI);
          const p=on?sweep:1-sweep;
          const lift=on?0:sin(PI*q)**2;
          shoe.position.set(s*(6+29*p)-9*lift-4.3, .06+16*lift,17-42*p+6*lift);
          shoe.rotation.x=-.42*lift;
          shoe.rotation.y=s*(.027+.355*p)-.14*lift;
          shoe.rotation.z=.048+s*(.045+.11*p)+lift*.18;
          if(rig.lunge) {
            const k=rig.lunge, leading=s===inward;
            shoe.position.z+=((leading?32:-29)-shoe.position.z)*k;
            shoe.position.x+=(s*13-shoe.position.x)*k;
            shoe.position.y+=((leading?.08:3)-shoe.position.y)*k;
            shoe.rotation.y*=1-k;
            shoe.rotation.x+=((leading?.04:-.32)-shoe.rotation.x)*k;
            shoe.rotation.z*=1-k;
          }
          if(move) {
            const k=Math.min(1,air*1.49);
            // On a spin cross the free foot behind the supporting leg.
            // On a stride jump the legs split along the direction of travel.
            const free=s===inward, spin=move.spin;
            shoe.position.x+=(s*(spin?6:23)-shoe.position.x)*k;
            shoe.position.y+=( (free?17:3)-shoe.position.y)*k;
            shoe.position.z+=((free?-1:1)*(spin?17:39)-shoe.position.z)*k;
            shoe.rotation.x+=((free?-.92:.16)-shoe.rotation.x)*k;
            shoe.rotation.z*=1-k;
          }
          continue;
        }
        const push = s * wave * strength,
          up = max(0, -s * swing) ** 2 * strength;
        shoe.position.z = 23 * push;
        shoe.rotation.x = -0.45 * up;
        shoe.position.y = 14 * up + jump * (s > 0 ? 5 : 2);
        if (winner) shoe.rotation.x = -0.31 * jump;
        if (closing && s!==inward) {shoe.rotation.x -= .63*five;shoe.position.y+=five*6;}
        shoe.position.x = s * (15 + max(-push, 0) * 24) + lean * 16 * wave;
        shoe.rotation.y = 0.18 * s + 0.24 * push + 0.23 * lean;
        // Cross the returning skate under the centre of mass while cornering.
        shoe.position.x -= lean * up * 42;
        shoe.position.z += up * 9;
        shoe.position.y += up * 4;
        shoe.rotation.z = 0.15 * push;
      }

      if(move){
        camera.updateMatrixWorld();
        const hand=arms.find(([,side])=>side===inward)[0];
        const project=(parent,y)=>{
          const spot=parent.localToWorld(new T.Vector3(0,y,0)).project(camera);
          return {x:800+800*spot.x,y:450-450*spot.y};
        };
        d.palm=project(hand,-37);
        d.chest=project(body,57);
      }
      star(t,u,strength,energy,winner,skate?head.rotation.y-skate.side:base.rotation.y+head.rotation.y-rig.yaw,closing);
    };
  }
  const models=[spirit(0),spirit(1)];
  let venue=null;
  // Legacy boards continue with their original camera if an arena asset fails.
  if(window.createWinterArena && window.iceBowl) {
    const originals=new Set(scene.children);
    try { venue=window.createWinterArena(T,r,scene,world); }
    catch(error) {
      for(const object of scene.children.slice())if(!originals.has(object))scene.remove(object);
      console.warn('Winter arena unavailable',error);
    }
  }
  let inBowl=false;
  function dispose() {
    const shapes=new Set(), paints=new Set(), textures=new Set([fleece,rib,halo]);
    scene.traverse(o=>{
      if(o.geometry&&!o.isSprite)shapes.add(o.geometry);
      if(o.material)paints.add(o.material);
      if(o.material?.map)textures.add(o.material.map);
    });
    for(const asset of [...shapes,...paints,...textures])asset.dispose();
    venue?.dispose();
    r.dispose();
  }
  let density=1;
  function render(who,t,rig){
    if(rig.audit && rig.crossing==null) {
      if(inBowl)venue.prepare(rig,t);
      inBowl=false;
      r.clear();
      return;
    }
    // Tufts are randomly distributed. Reduce complete pairs of triangles
    // before reducing the resolution of the image or touching the clock.
    if (density!==(rig.detail||1)) {
      density=rig.detail||1;
      for(const coat of coats.values())
        coat.setDrawRange(0,6*Math.floor(coat.attributes.position.count*density/6));
    }
    const tracking=venue?.prepare(rig,t);
    inBowl=!!tracking;
    if(tracking)camera=tracking;
    else cameraRig(rig);
    models.forEach((draw, i) => draw(who[i], t, rig));
    if(tracking)venue.draw(rig);
    else r.render(scene, camera);
  }
  let primed=false;
  return {
    dispose,
    arena:!!venue,
    resize: (w) => r.setSize(w, Math.round((w * 9) / 16), false),
    frame: (who,t,rig) => {
      // Warm the track, the medal material and both podium geometries
      // offscreen. Never show these unscored frames on the projector.
      if(!primed && venue && rig.waiting && !rig.noMotion){
        primed=true;
        r.compile(scene,camera);
        for(const court of [false,true]){
          const positions=who.map(p=>({...p,winner:court}));
          const sample={...rig,positions,inBowl:!court,court,waiting:false,
            shot:court?'podium':'front',leader:0,salute:court?.75:0,
            age:1.2,five:0,time:0,dt:0,festival:{spires:1},numbers:null};
          render(positions,t,sample);
        }
      }
      render(who,t,rig);
    }
  };
};
