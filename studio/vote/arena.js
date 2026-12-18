/* The same scene drives the title camera pass and the live, score-reactive set.
   The host supplies only a public ratio and two pulses. No vote or identity data. */
function Arena3D(T, recording) {
  'use strict';
  const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos;
  const ease=(a,b,t)=>{const s=Math.min(1,Math.max(0,(t-a)/(b-a)));return s*s*(3-2*s)};
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:recording,powerPreference:'low-power'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,16/9,.1,150);
  const canvas=renderer.domElement;
  const group=(parent)=>{const g=new T.Group();parent.add(g);return g};
  const vault=group(scene), halo=group(vault), star=group(vault), flights=group(scene), lines=group(vault);
  const vector=(...a)=>new T.Vector3(...a);
  const warm=0xffc056, white=0xfff6db, blue=0x087fff, red=0xff2841;
  let seed=4321;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function mesh(g,geom,mat){const m=new T.Mesh(geom,mat);g.add(m);return m}
  function flat(c){return new T.MeshBasicMaterial({color:c,side:T.DoubleSide})}
  // Studio softboxes reflected in polished metal, with a dark horizon.
  function metal(color,amount=1){
    return new T.ShaderMaterial({
      uniforms:{pigment:{value:new T.Color(color)},strength:{value:amount}},
      side:T.DoubleSide,vertexShader:`
        varying vec3 n;varying vec3 v;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal;v=-mv.xyz;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
      varying vec3 n;varying vec3 v;uniform vec3 pigment;uniform float strength;
      float box(float k,float w){return 1.-smoothstep(0.,w,abs(k));}
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(v),R=reflect(-V,N);
        float edge=pow(1.-abs(dot(N,V)),2.);
        float l=.24+.28*R.y+.42*max(0.,N.y)+.12*R.x;
        float a=R.y+.24*R.x+.2*R.z;
        float b=R.x-.18*R.z;
        float spec=.93*box(a-.74,.27)+.7*box(a+.52,.21)+.55*box(b+.44,.24)+.4*box(b-.67,.13);
        float strip=box(a-.58,.042)+box(a+.56,.04)+box(b+.55,.075)+box(b-.69,.035);
        vec3 col=pigment*(max(.08,l)+spec*strength+.28*edge+.24)+vec3(.012,.035,.08)+
          mix(pigment,vec3(1.),.4)*(.42*spec*spec+.87*strip+.14*edge)*strength;
        gl_FragColor=vec4(col,1.);
      }`
    });
  }
  const gold=metal(warm),silver=metal(0xcae8ff),onyx=metal(0x18336e,.7);
  const alloy=[metal(blue),metal(red)], accent=[flat(0x7aefff),flat(0xffb59a)],shine=flat(white);
  const tire=(g,r,w,mat,z=0,arc=TAU,angle=0)=>{let m=mesh(g,new T.TorusGeometry(r,w,12,Math.ceil(144*arc/TAU),arc),mat);m.position.z=z;m.rotation.z=angle;return m};
  function belt(g,r,w,h,z,start,len,mat){
    const path=new T.Shape();
    path.absarc(0,0,r+w,start,start+len,false);
    path.absarc(0,0,r,start+len,start,true);
    path.closePath();
    const b=Math.min(.018,w*.24);
    const m=mesh(g,new T.ExtrudeGeometry(path,{depth:h,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:64}),mat);
    m.position.z=z;return m;
  }
  // Raised, folded metal leaves grow in pairs up both sides after approval.
  const laurels=group(scene),leaves=[];
  const leaf=new T.BufferGeometry();
  const blade=[];
  for(const d of [-1,1]){
    const ridge=[0,.54,.13],base=[0,0,0],tip=[0,1,0],elbow=[d*.16,.48,.02];
    blade.push(...base,...elbow,...ridge,...ridge,...elbow,...tip);
  }
  leaf.setAttribute('position',new T.Float32BufferAttribute(blade,3));leaf.computeVertexNormals();
  for(const d of [-1,1]){
    const arc=u=>vector(d*(3.33+1.81*sin(u*2.21)), -1.81+3.77*u, .13*cos(u*5));
    const stem=new T.CatmullRomCurve3(Array.from({length:28},(_,j)=>arc(j/27)));
    mesh(laurels,new T.TubeGeometry(stem,48,.015,6,false),gold);
    for(let j=0;j<14;j++){
      const u=.04+j/15;
      for(const side of [-1,1]){
        const m=mesh(laurels,leaf,gold);
        m.position.copy(arc(u));
        m.rotation.z=d*(-Math.atan(1.06*cos(u*2.21))+side*.78);
        leaves.push({m,j,side,d});
      }
    }
  }
  let awardAt=null;
  const parts=[];
  function rim(r,lean,velocity,bold){
    const g=group(halo);parts.push({g,lean,velocity});
    tire(g,r,.026,bold?gold:silver);
    tire(g,r+.075,.009,shine);
    for(let i=0;i<2;i++){
      const a=Math.PI*i+.09;
      belt(g,r+.11,bold?.32:.12,.11,-.08,a,Math.PI-.21,alloy[i]);
      tire(g,r+.136,.021,accent[i],.066,2.84,a+.02);
      tire(g,r-.053,.016,gold,.036,2.1,a);
    }
    tire(g,r+(bold?.476:.265),.028,gold);
    return g;
  }
  rim(2.03,.36,.46,true);rim(2.72,-.48,-.29,false);rim(3.32,.52,.18,false);
  tire(halo,1.958,.083,onyx,0);
  tire(halo,1.94,.026,shine,.073);
  const dial=group(halo);
  const tick=new T.InstancedMesh(new T.BoxGeometry(1,1,1),flat(0xffde93),120);
  const temp=new T.Object3D();
  for(let i=0;i<120;i++){
    let a=i*TAU/120;
    temp.position.set(2.61*cos(a),2.61*sin(a),.054);
    temp.rotation.z=a;temp.scale.set(i%5?.071:.17,i%5?.022:.048,.064);
    temp.updateMatrix();tick.setMatrixAt(i,temp.matrix)
  }
  dial.add(tick);
  const starCore=group(star);
  // A faceted gold north star, built from a front and back pyramid per spoke.
  const facets=[];
  for(let i=0;i<10;i++){
    const p=j=>{const a=j*TAU/10+TAU/4,r=j%2?.79:1.68;return [r*cos(a),r*sin(a),0]};
    facets.push(0,0,.61,...p(i),...p(i+1),0,0,-.61,...p(i+1),...p(i));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(facets,3));geo.computeVertexNormals();
  mesh(starCore,geo,gold);
  const compass=group(star);
  tire(compass,1.79,.034,gold);tire(compass,1.84,.009,shine);
  // Textured additive lamps, without external maps.
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.08,.78],[.21,.35],[.52,.09],[1,0]])gr.addColorStop(p,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(c);
  function lamp(g,col,x,y,z,w,h,o){
    const m=new T.Sprite(new T.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));
    m.position.set(x,y,z);m.scale.set(w,h,1);g.add(m);return m;
  }
  const sparks=group(scene), coords=[];
  for(let i=0;i<1650;i++)coords.push((rand()-.5)*46,(rand()-.5)*30,-rand()*24-2);
  const dust=new T.BufferGeometry();dust.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  sparks.add(new T.Points(dust,new T.PointsMaterial({map,color:0xffefc9,size:.145,opacity:.87,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  const glints=[];
  for(let i=0;i<10;i++){
    const theta=TAU*i/10,rad=i%2?2.75:2.04,x=rad*cos(theta),y=rad*sin(theta),col=i%3?0xffda8f:0x85daff;
    glints.push(lamp(dial,col,x,y,.17,1.24,.17,.7));lamp(dial,col,x,y,.18,.48,.48,1)
  }
  const beams=[];
  for(let i=0;i<2;i++){
    const sign=i?1:-1, color=i?0xff1838:0x0279ff;
    beams.push(lamp(scene,color,sign*3.9,-.5,-.8,11,6,.8));
    if(recording)lamp(scene,color,sign*7,.3,-.5,18,9,.58);
    lamp(scene,0x3760d8,sign*2,3,-4,13,9,.42);
  }
  lamp(star,0xff8923,0,0,-.47,6.2,6.2,.65);
  lamp(star,0xffdf95,.02,1.59,.22,2.6,.3,1.1);
  // Folded sheets, including distinct valleys, keels and coloured trailing fins.
  const jets=[];
  function plane(i){
    const sign=i?1:-1;
    const g=group(flights);
    const tip=[1.42,0,0], keel=[-.64,-.37,0];
    for(const side of [-1,1]){
      const inside=[-1.02,.02,side*.19],wing=[-1.22,.28,side*1.02],mark=[-.54,.21,side*.75];
      for(const [mat,points] of [[silver,[tip,inside,wing]],[alloy[i],[tip,keel,inside]],[gold,[tip,wing,mark]]]){
        const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geom.computeVertexNormals();
        mesh(g,geom,mat);
      }
    }
    lamp(g,i?0xff5841:0x3acaff,-.93,.04,0,2.5,1.21,1.2);
    const trace=new T.Group();flights.add(trace);
    const trail=[];
    for(let j=0;j<4;j++){
      const geom=new T.BufferGeometry(),nums=new Float32Array(48*3);
      geom.setAttribute('position',new T.BufferAttribute(nums,3));
      const m=new T.Line(geom,new T.LineBasicMaterial({color:j?i?0xff4f51:0x008dff:0xffefaf,transparent:true,opacity:j?.65:1,blending:T.AdditiveBlending}));
      m.frustumCulled=false;trace.add(m);trail.push(nums);
    }
    jets.push({sign,g,trace,trail});
  }
  if(recording){plane(0);plane(1)}
  // Two illuminated tracks disappearing into the depth of the arena.
  for(let side=0;side<2;side++)for(let j=0;j<13;j++){
    const pts=[];
    for(let n=0;n<66;n++){
      const u=n/65;
      pts.push(vector((side?1:-1)*(1.69+14*u),-1.34-1.13*Math.sin(u*3.44)+j*.054-.28*u, -1.3+4.3*u+j*.07));
    }
    mesh(lines,new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,j%6===0?.044:.012,6,false),
     j%6===0?alloy[side]:j%4?accent[side]:gold);
  }
  const floor=group(vault);
  for(let j=0;j<9;j++){
    const t=tire(floor,3.2+j*.67,j%4?.011:.045,j%4?onyx:gold,-j*.25);
    t.rotation.x=1.38;t.position.y=-2.46-j*.12;
  }
  const axis=vector(1,0,0),aim=new T.Quaternion(),roll=new T.Quaternion();
  function size(w,h){
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function draw(t,mode,ratio=0,left=0,right=0){
    const movie=mode==='flight',end=mode==='final',energy=Math.max(left,right);
    const rise=movie?ease(0,3.6,t):1, tilt=movie?1-rise:0;
    const finish=movie?ease(4.75,6,t):0;
    const z=movie?6.6+rise*7.8-finish*9.7:end?13.4:14.5;
    camera.position.set(tilt*4.4,tilt*2.98,z);
    if(!movie&&!end)camera.position.z*=Math.max(.977,1.778/camera.aspect);
    camera.lookAt(0,0,0);camera.rotateZ(-tilt*.74+finish*.31);
    vault.position.y=movie?.55*rise:end?.1:.24;
    vault.rotation.y=movie?-.61*tilt:sin(t*.4)*.105+(left-right)*.085;
    vault.rotation.x=movie?-.53*tilt:sin(t*.51)*.077;
    halo.rotation.z=movie?tilt*1.12+finish*1.5:ratio*.44;
    dial.rotation.z=t*.12;
    star.visible=movie||end;
    floor.visible=movie;
    lines.visible=!end;
    if(!movie){
      halo.visible=!end;
      laurels.visible=end;
      halo.scale.setScalar(.84+.022*energy);
      if(end){
        if(awardAt==null) awardAt=t;
        const age=t-awardAt;
        laurels.scale.x=1.10*camera.aspect/1.778;
        for(const {m,j,side,d} of leaves){
          m.scale.setScalar((.62-j*.011)*ease(.04+j*.045,.48+j*.045,age));
          m.rotation.y=d*(.65*sin(t*1.4-j*.25)+.28*side);
        }
      }else awardAt=null;
      lines.scale.y=1.33;
      lines.position.y=-.48+.22*energy;
      star.position.y=2.41;
      star.scale.setScalar(.205);
    }
    starCore.rotation.y=movie?6.28*ease(0,3.32,t)-.09+.2*sin(t*2):.55*sin(t*1.56);
    starCore.rotation.z=movie?tilt*.84:0;
    starCore.scale.setScalar(movie?1-.9*finish:1);
    star.position.z=movie?.16:0;
    parts.forEach(({g,velocity,lean},i)=>{
      g.rotation.x=lean*(tilt*2.33+.56*sin(t*.69+i)+.37*energy);
      g.rotation.y=lean*(1.76*tilt+.58*cos(.53*t+i)+finish*1.8);
      g.rotation.z=(movie?t*.58:t*.27)*velocity+TAU/4;
    });
    lines.rotation.x=.18*sin(.81*t);floor.rotation.y=.08*sin(t*.52);
    sparks.rotation.z=.013*t;sparks.position.z=movie?t*.9:0;
    glints.forEach((m,i)=>m.material.opacity=.32+.77*Math.pow(Math.abs(Math.sin(1.76*t+5*i)),10));
    beams.forEach((m,i)=>{m.material.color.setHex(end?0xffb853:i?0xff1838:0x0279ff);m.material.opacity=end?.16:.71+(i?right:left)*.76;m.position.y=.63*sin(t*.9+i)});
    flights.visible=movie;
    laurels.visible=end;
    if(movie)for(const {g,trace,trail,sign} of jets){
      const position=(s,j=0)=>{
        const u=ease(-.28,4.28,s),a=-2.29+u*5.25, r=2.44+1.4*Math.pow(1-u,2)+j*.065;
        return vector(sign*(r*cos(a)-ease(2.78,4.50,s)*8),r*sin(a)*.79+.3-sign*.26,1.61+.46*cos(a)+.4*sign+ease(3.08,4.5,s)*2);
      };
      g.position.copy(position(t));g.scale.setScalar(.75);
      const dir=position(t+.01).sub(position(t-.01)).normalize();
      aim.setFromUnitVectors(axis,dir);roll.setFromAxisAngle(axis,.6+sign*.31+.37*sin(t*3));g.quaternion.copy(aim).multiply(roll);
      trail.forEach((arr,j)=>{
        for(let n=0;n<48;n++)position(t-.08-n*.014,j).toArray(arr,n*3);
        trace.children[j].geometry.attributes.position.needsUpdate=true;
      });
    }
    renderer.setClearColor(0x030a22,movie?1:0);
    if(!movie) {
      const focus = (end?0:.015);
      camera.setViewOffset(canvas.width,canvas.height,0,focus*canvas.height,canvas.width,canvas.height);
    }
    renderer.render(scene,camera);
  }
  function dispose(){
    const used=new Set();
    scene.traverse(m=>{if(m.geometry)used.add(m.geometry);if(m.material)used.add(m.material)});
    used.forEach(m=>m.dispose());map.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {canvas,size,draw,dispose}
}
