/* Winter Games. All distances in metres. This stage only sees the public rig.
   The timers, score, film cancellation and winner lock remain in the desk. */
window.createWinterArena = function(T, renderer, scene, actors) {
  'use strict';
  const data=window.iceBowl;
  if(!data || !renderer.capabilities.isWebGL2) return null;
  const {PI,sin,cos,max,min,abs}=Math, tau=2*PI;
  const clamp=x=>Math.max(0,Math.min(x,1));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const unpack=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer;
  const coordinate=new Int16Array(unpack(data.positions));
  const positions=[],colors=[];
  for(let j=0;j<coordinate.length;j+=4){
    positions.push(coordinate[j]/800,coordinate[j+1]/800,coordinate[j+2]/800);
    colors.push(...data.materials[coordinate[j+3]]);
  }
  const bowl=new T.Group();scene.add(bowl);
  const field=new T.Group();bowl.add(field);
  const camera=new T.PerspectiveCamera(36,16/9,.035,94);
  const clock={value:0}, party={value:0}, mirror={value:1}, count={value:0};
  // x: northern lights, y: ice ridges, z: final sprint, w: face-off.
  const act={value:new T.Vector4()}, shock={value:-1};
  // x: ballot ripple, y: team (0.5 for a neutral tally), z: pass, w: last five
  const wavefront={value:new T.Vector4(-1,.5,0,0)};
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('tint',new T.Uint8BufferAttribute(colors,3,true));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(unpack(data.index)),1));
  const grandstand=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{clock,party,mirror,act,shock,wavefront},
    vertexShader:`attribute vec3 tint;
      varying vec3 shade; varying vec3 w;
      void main(){w=position;shade=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock,party,mirror,shock; uniform vec4 act,wavefront; varying vec3 shade; varying vec3 w;
      void main(){
        float h=w.y; float a=atan(w.z,w.x);
        vec3 c=shade; float light=smoothstep(.68,1.,max(c.r,c.b));
        if(h>.22 && h<1.245 && length(w.xz)<21.01){
          float u=fract(24.*a/6.283185-.062*clock);
          float tick=fract(8.*u+.53*h);
          float dash=smoothstep(.18,.23,tick)*(1.-smoothstep(.42,.48,tick));
          float vane=step(.65,u)*smoothstep(.66,.8,u);
          c=mix(vec3(.025,.17,.38),vec3(.13,.73,1.),dash*vane);
          c+=vec3(.06,.16,.22)*pow(1.-abs(2.*u-1.),5.);
        }
        float sweep=pow(.5+.5*cos(a*12.+clock*.88),6.);
        c+=vec3(.032,.1,.135)*sweep*smoothstep(.5,4.,h);
        c=mix(c,vec3(.08,.185,.33),.19*smoothstep(17.,49.,distance(cameraPosition,w)));
        c=mix(c,vec3(dot(c,vec3(.25,.56,.19)))*vec3(1.34,.96,.64),party*.52);
        c*=1.-party*.48*(1.-light);
        float curtain=sin(a*9.+clock*.76)+.53*sin(14.*a-clock);
        float crown=exp(-.27*abs(h-4.9-curtain*1.85));
        float rays=.5+.5*cos(a*139.+h*.66+curtain*2.);
        vec3 boreal=mix(vec3(.02,.94,.66),vec3(.49,.17,.96),.52+.45*sin(7.*a+clock*.57));
        c=mix(c,c*vec3(.57,.84,1.)+boreal*crown*(.2+.3*rays),act.x);
        c=mix(c,c*vec3(1.05,.55,.98)+vec3(.24,.012,.25)*sweep,act.y);
        c=mix(c,c*vec3(1.32,.63,.72)+vec3(.56,.05,.05)*sweep,act.z);
        c=mix(c,c*vec3(.52,.47,.83)+vec3(.072,.017,.31)*sweep,act.w);
        if(h<1.3){
          float chevron=fract(52.*a/6.283185+abs(h-.74)*.42-.91*clock);
          c+=mix(boreal,vec3(1.,.19,.32),act.z)*step(.65,chevron)*.7*act.x;
        }
        c*=1.-act.w*.45;
        vec3 colour=mix(vec3(.05,.68,1.),vec3(1.,.22,.38),wavefront.y);
        float rail=max(0.,wavefront.x)*17.-3.6;
        float beacon=1.-smoothstep(.24,2.1,abs(h-rail));
        float bank=pow(max(0.,cos(a*12.+clock*4.)),9.);
        c+=colour*(beacon*.6+wavefront.z*(.16+bank)*.66);
        c+=vec3(.16,.38,.55)*shock*sweep;
        c+=vec3(.68,.64,.41)*wavefront.w*smoothstep(8.,13.,h)*bank;
        c+=vec3(.12,.5,.78)*pow(max(0.,cos(a*24.-clock*2.)),32.)*act.w;
        gl_FragColor=vec4(c,1.);
      }`
  }));
  field.add(grandstand);
  let rnd=622070;
  function random(){rnd=(1664525*rnd+1013904223)>>>0;return rnd/4294967296;}
  function points(p,c,shader,frag,add=false) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('param',new T.Float32BufferAttribute(c,4));
    const mat=new T.ShaderMaterial({uniforms:{clock,party,scale,mirror,count,wavefront},
      transparent:true,blending:add?T.AdditiveBlending:T.NormalBlending,depthWrite:false,
      vertexShader:`uniform float clock,party,mirror,scale,count; uniform vec4 wavefront;
       attribute vec4 param; varying vec4 v;
       void main(){vec3 pos=position; v=param;
       float size=param.w; `+shader+`
       vec4 q=modelViewMatrix*vec4(pos,1.);
       gl_Position=projectionMatrix*q;
       gl_PointSize=clamp(size*scale/(-q.z),1.,202.);}`,
      fragmentShader:`varying vec4 v; uniform float party,clock; void main(){
       vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard;
       `+frag+`}`});
    const mesh=new T.Points(geo,mat);field.add(mesh);mesh.frustumCulled=false;return mesh;
  }
  const scale={value:1000};
  const fans=[],jackets=[],bulbs=[],lanterns=[];
  function spot(a,r,h,b,s,kind=0){
    bulbs.push(cos(a)*r,h,sin(a)*r);lanterns.push(b,random(),kind,s);
  }
  for(let row=0;row<19;row++){
    const upper=row>=10, i=upper?row-10:row;
    const rad=(upper?30:22)+.73*i+.33, y=(upper?6.7:1.5)+.405*i;
    for(let section=0;section<24;section++){
      const n=upper?14:11;
      for(let k=0;k<n;k++){
        const a=(section+.092+.818*(k+.25+random()*.45)/n)*tau/24;
        if(random()<.048)continue;
        fans.push(rad*cos(a),y+.53+random()*.18,rad*sin(a));
        jackets.push(random(),random(),random(),.56+random()*.26);
        if(random()<.28)spot(a,rad-.34,y+1+random()*.32,random(),.66,2);
      }
    }
  }
  for(let k=0;k<24;k++){
    const a=k*tau/24;spot(a,28.35,13.4,k%4?.2:.81,11.2);
    spot(a,27,15.1,.38,3);
    for(let j=-3;j<=3;j++)spot(a+.017*j,28.27,13.3,k%4?.16:.95,1.97);
    if(k%2===0){
      spot(a,24.5,2.58+1.1*(k%6?4.25:5.3),1,3.6);
      for(let j=0;j<34;j++)spot(a+.039*sin(j*1.92)*(1-j/42),23.95+random()*.4,2.87+j/34*(k%6?4:5),.91,.51);
    }
  }
  for(let k=0;k<252;k++)spot(k*tau/252,20.72,1.52,k%63,1.06,1);
  const crowd=points(fans,jackets,`
    float wave=1.-smoothstep(.04,2.8,abs(pos.y-wavefront.x*17.+3.6));
    pos.y+=.25*wave+.19*wavefront.z;
    pos.y+=.061*sin(pos.x*3.+clock*3.+param.g*9.)+.13*party*abs(sin(clock*4.+param.g*11.));
  `,`
    vec3 coat=mix(vec3(.03,.11,.27),vec3(.09,.45,.68),v.x);
    if(v.y>.84) coat=vec3(.8,.25,.18); if(v.x>.82) coat=vec3(.93,.56,.19);
    float face=length((q-vec2(0.,-.22))*vec2(.97,1.14));
    if(face<.79)coat=mix(vec3(.48,.65,.89),vec3(.98,.91,.81),v.z);
    if(length(vec2(abs(q.x)-.27,q.y+.2))<.105)coat=vec3(.025,.07,.12);
    if(length(vec2(abs(q.x)-.78,q.y+.2))<.227)coat=vec3(.14,.36,.78)*(.5+v.x);
    if(length(vec2(abs(q.x)-.42,q.y-.016))<.127)coat=mix(coat,vec3(1.,.34,.41),.66);
    gl_FragColor=vec4(coat*(.69-.36*party)*(.9-.34*d),.95);
  `);
  const haze=points(bulbs,lanterns,`
    if(param.z==1.){v.x=param.x<count?.05:-1.;size*=param.x<count?1.:.32;}
    if(param.z==2.){
      float wave=1.-smoothstep(.04,2.8,abs(pos.y-wavefront.x*17.+3.6));
      pos.x+=.159*cos(4.8*clock+param.g*13.);
      pos.y+=.13*sin(6.*clock+param.g*20.)+.31*wave+.22*wavefront.z;
      size*=1.02+.16*sin(param.g*12.+clock*2.44)+wave*.64;
    }
  `,`
    float core=exp(-81.*d*d),haze=exp(-6.*d*d);
    vec3 rgb=mix(vec3(.32,.71,1.),vec3(1.,.51,.138),smoothstep(.53,.94,v.x));
    rgb=mix(rgb,vec3(1.,.59,.16),party*.87);
    if(v.z==1.)rgb=v.x<0.?vec3(.028,.03,.05):vec3(.24,.91,1.);
    float amp=v.z==2.?.69+.15*sin(clock*5.+v.y*25.):v.z==1.?1.:.55;
    if(v.z==2.){
      float stick=abs(q.x+q.y*sin(4.8*clock+v.y*13.)*.53);
      core=.29*core+.65*(1.-smoothstep(.055,.23,stick))*(1.-smoothstep(.37,.8,abs(q.y)));
    }
    gl_FragColor=vec4(rgb*(2.1*core+.66*haze+.25*exp(-42.*abs(q.y))*(1.-d)),amp);
  `,true);
  const snow=[],twinkles=[];
  for(let i=0;i<980;i++){
    const a=random()*tau,r=11+random()*12;
    snow.push(r*cos(a),random()*13,r*sin(a));twinkles.push(random(),random(),random(),.009+random()*.037);
  }
  const flakes=points(snow,twinkles,`
    pos.y=mod(pos.y-clock*(.41+param.x*.65),13.);
    pos.x+=.62*sin(clock*.9+param.z*45.);
    pos.z+=.55*cos(clock*.8+param.y*35.);
    v.a=smoothstep(.45,4.,distance(cameraPosition,pos));
  `,`gl_FragColor=vec4(mix(vec3(.79,.93,1.),vec3(1.,.73,.22),party),.58*v.a*(1.-d*d));`,true);
  // Faceted prisms beyond the rail. One mesh for the entire perimeter,
  // also rendered in the reflection pass. No per-frame geometry uploads.
  const ridge=[],facets=[];
  for(let k=0;k<48;k++) for(let member=-1;member<=1;member++){
    const a=tau*k/48+member*.033, r=20.18-.24*Math.abs(member);
    const height=(member===0 ? 2.89 : 1.63)+.58*cos(k*1.7+member);
    const axis=member*.47+.13*sin(7*k), hue=.5+.5*sin(7*a);
    const v=(angle,h,rr)=>[r*cos(a)+rr*cos(angle+a)-axis*h*sin(a),h*height,
                            r*sin(a)+rr*sin(angle+a)+axis*h*cos(a)];
    for(let j=0;j<6;j++){
      const f=j*PI/3,b=(j+1)*PI/3;
      const left=v(f,0,.5),right=v(b,0,.5),corner=v(f,.71,.41),next=v(b,.71,.41);
      for(const point of [left,right,corner,corner,next,right,corner,next,v(0,1,0)]){
        ridge.push(...point);
        facets.push(a,hue,.26+.68*(.5+.5*sin(j*5.01+1.45*k)),point[1]/height);
      }
    }
  }
  const pillars=new T.BufferGeometry();
  pillars.setAttribute('position',new T.Float32BufferAttribute(ridge,3));
  pillars.setAttribute('facet',new T.Float32BufferAttribute(facets,4));
  const crystals=new T.Mesh(pillars,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{act,clock,shock},
    vertexShader:`uniform vec4 act; uniform float clock,shock;attribute vec4 facet;
     varying vec4 v; varying float wave;
     void main(){
       vec3 p=position;v=facet;
       wave=.5+.5*sin(facet.x*9.-clock*2.7);
       p.y*=max(act.y,act.w)*(.68+.21*wave+.49*act.w+.26*shock);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    fragmentShader:`varying vec4 v; varying float wave; uniform vec4 act;uniform float shock;
      void main(){
        vec3 base=mix(vec3(.01,.59,1.),vec3(.87,.24,1.),v.y);
        base=mix(base,vec3(1.,.09,.31),act.z*.62);
        base=mix(base,vec3(.15,.63,1.),act.w*.36);
        vec3 color=mix(base,vec3(.76,.98,1.),smoothstep(.68,1.,v.w));
        color*=v.z*(.3+.56*wave)+.15;
        float glint=smoothstep(.9,1.,sin(55.*v.w+v.x*11.+cos(v.w*4.)*16.));
        color+=.099*glint*base;
        color+=.23*smoothstep(.8,1.,wave)*v.w*vec3(.7,.94,1.);
        color+=vec3(.28,.51,.7)*(smoothstep(.85,1.,v.w)+.46*shock);
        gl_FragColor=vec4(color,1.);
      }`
  }));
  field.add(crystals);
  const target=new T.WebGLRenderTarget(512,288,{depthBuffer:true,stencilBuffer:false});
  const resolution={value:new T.Vector2(1440,810)};
  const marks=new Float32Array(6);
  const tex=document.createElement('canvas');tex.width=tex.height=1024;
  const g=tex.getContext('2d');
  g.fillStyle='#808080';g.fillRect(0,0,1024,1024);
  for(let j=0;j<27000;j++){
    g.beginPath(); const x=random()*1024,y=random()*1024,a=random()*tau;
    const length=12+random()*220,wd=random();
    g.moveTo(x,y);g.quadraticCurveTo(x+.43*length*sin(a)+6,y+.43*length*cos(a),x+length*sin(a),y+length*cos(a));
    g.strokeStyle=random()<.35?'rgba(18,22,29,.31)':'rgba(245,253,255,.37)';
    g.lineWidth=.14+1.12*wd**4;g.stroke();
  }
  const frost=new T.CanvasTexture(tex);frost.wrapS=frost.wrapT=T.RepeatWrapping;frost.anisotropy=4;
  const floor=new T.Mesh(new T.CircleGeometry(21.1,144),new T.ShaderMaterial({
    uniforms:{clock,party,act,shock,wavefront,reflection:{value:target.texture},resolution,frost:{value:frost},
      boots:{value:marks},finish:{value:0},banner:{value:0}},
    vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 w; uniform sampler2D reflection,frost; uniform vec2 resolution;
    uniform float clock,party,finish,banner,shock;uniform vec4 act,wavefront; uniform vec3 boots[2];
    float line(float x,float width){float aa=max(fwidth(x)*.7,.0007);return 1.-smoothstep(width-aa,width+aa,abs(x));}
    void main(){
      vec2 p=w.xz;float r=length(p);float a=atan(p.y,p.x);
      float dist=distance(cameraPosition,w),v=clamp(cameraPosition.y/dist,0.,1.);
      float film=texture2D(frost,p*.13).r-.5;
      float cut=texture2D(frost,p*mat2(-.42,.16,.16,.42)).r-.5;
      vec2 st=gl_FragCoord.xy/resolution;
      vec2 delta=vec2(.002*film, (.024*film+.008*cut))*(.49+v);
      vec2 tap=vec2(0.,.0035+.007*v);
      vec3 refl=texture2D(reflection,st+delta).rgb*.56+
        .22*(texture2D(reflection,st+delta+tap).rgb+texture2D(reflection,st+delta-tap).rgb);
      float lanes=line(r-13.4,.019)+line(abs(r-13.4)-2.49,.038)+line(abs(r-13.4)-2.64,.016);
      float inset=1.-smoothstep(2.54,2.59,abs(r-13.4));
      float splash=pow(.5+.5*cos(a*24.+r*.47),5.);
      vec3 ice=mix(vec3(.045,.16,.34),vec3(.17,.48,.68),inset*.62+v*.34);
      ice+=vec3(.09,.19,.27)*splash*.33;
      ice+=vec3(.076,.13,.17)*(.5+.5*sin(77.*r+.6*cos(a*9.)))*.24*inset;
      vec3 light=mix(vec3(.54,.89,1.),vec3(.98,.74,.34),party);
      ice+=light*lanes*.76;
      float tick=fract(a*48./6.2831853);
      ice+=light*line(r-10.12,.16)*step(.935,tick)*.89;
      // Circular pools from the overhead lamps and long grazing reflections.
      float flare=pow(max(0.,cos(a*12.+.074*r)),12.)*exp(-.1*abs(r-14.));
      ice+=vec3(.24,.148,.059)*flare;
      float glint=pow(.5+.5*cos(12.*a+.4*r+clock*.41),6.);
      ice=mix(ice,vec3(.028,.057,.165)+vec3(.35,.18,.026)*glint,party*.84);
      ice+=pow(max(0.,film+.36*cut),2.)*2.7+.18*film+.14*cut;
      float ground=min(length(p-boots[0].xz),length(p-boots[1].xz));
      float local=1.-smoothstep(.45,3.7,ground);
      vec3 c=mix(ice,refl,.325-.21*v+.1*local)+(.13+.087*local)*refl+light*max(0.,film)*.23;
      if(wavefront.x>0.){
        vec3 tint=mix(vec3(.08,.77,1.),vec3(1.,.25,.32),wavefront.y);
        vec2 origin=mix(boots[0].xz,boots[1].xz,wavefront.y);
        float r0=length(p-origin)-wavefront.x*11.;
        c+=tint*(.8*line(r0,.058)+.18*line(r0+.39,.18))*(1.-wavefront.x);
      }
      c+=light*.27*glint*(1.-v);
      // Light chases on the ice project into the same world as the boots.
      vec3 teal=vec3(.08,.95,.81),violet=vec3(.64,.34,1.);
      vec3 neon=mix(teal,violet,act.y);
      neon=mix(neon,vec3(1.,.22,.24),act.z);
      float edge=abs(r-13.4);
      float chase=fract(38.*a/6.283185-.55*edge-clock*(.63+act.z));
      c=mix(c,c*vec3(.61,1.08,.97)+teal*glint*.16,act.x);
      c=mix(c,c*vec3(1.,.73,1.)+violet*glint*.19,act.y);
      c=mix(c,c*vec3(1.25,.74,.92)+vec3(.34,.035,.01)*glint,act.z);
      c+=act.x*neon*(line(edge-2.31,.044)+step(.76,chase)*line(edge-2.02,.23))*.71;
      c=mix(c,c*vec3(.59,.64,.95),act.w*.84);
      if(act.w>.001){
        vec2 centre=.5*(boots[0].xz+boots[1].xz);
        vec2 delta=p-centre;
        float R=length(delta);
        float petal=abs(sin(6.*atan(delta.y,delta.x)+.64*clock));
        float blades=line(R-1.91-.64*petal,.028)+line(R-2.68,.021);
        float ring=line(R-2.85,.035)+step(.85,petal)*line(R-2.85,.12);
        c+=act.w*vec3(.23,.76,1.)*(blades+ring)*.61;
        c+=shock*vec3(.82,.56,1.)*.32*exp(-.82*R);
      }
      if(banner>.5){
        vec2 v=vec2(cos(finish),sin(finish));
        vec2 q=vec2(dot(p,v)-13.4,dot(p,vec2(-v.y,v.x)));
        if(abs(q.x)<2.59&&abs(q.y)<.335)c=mix(c,mix(vec3(.045,.14,.32),vec3(.95),mod(floor(q.x*6.)+floor(q.y*6.),2.)),.85);
      }
      for(int j=0;j<2;j++){
        vec2 q=p-boots[j].xz;
        float height=max(0.,boots[j].y);
        c*=1.-.64*exp(-3.84*dot(q,q)/(1.+height*.9))/(1.+height*2.3);
      }
      gl_FragColor=vec4(c,1.);
    }`
  }));
  floor.rotation.x=-PI/2;bowl.add(floor);
  // Use the same weight transfer that drives each boot for trails and ice chips.
  const trails=[],chips=[],vel=[];
  for(let team=0;team<2;team++) for(let foot=-1;foot<=1;foot+=2){
    const xyz=new Float32Array(96*3),t=new Float32Array(96*4);
    const strip=new T.BufferGeometry();
    strip.setAttribute('position',new T.BufferAttribute(xyz,3));
    strip.setAttribute('param',new T.BufferAttribute(t,4));
    const indices=[];
    for(let i=0;i<47;i++){
      const k=i*2;
      indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    strip.setIndex(indices);
    const ribbon=new T.Mesh(strip,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{tint:{value:team?new T.Vector3(1,.125,.22):new T.Vector3(.05,.51,1)}},
      vertexShader:`attribute vec4 param;varying vec4 v;void main(){v=param;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 tint;varying vec4 v;void main(){
        float d=abs(v.x);float hot=1.-smoothstep(.025,.177,d);
        gl_FragColor=vec4(tint+vec3(.68)*hot,(1.-d)*v.z*v.y*(.75+.25*hot));
      }`
    }));
    ribbon.frustumCulled=false; bowl.add(ribbon);trails.push({team,foot,ribbon,xyz,t});
    for(let n=0;n<62;n++){chips.push(0,0,0);vel.push(random(),random(),random(),.006+random()*.021);}
  }
  const spray=points(chips,vel,'',`gl_FragColor=vec4(.81,.98,1.,.88*(1.-d*d));`,true);
  const bead=spray.geometry.attributes.position;
  function carve(phase,elapsed,paths,speed){
    let serial=0;
    for(const l of trails){
      const {team,foot,ribbon,xyz,t}=l;
      const p=paths[team],u=phase+team*2.35;
      const wing=sin(u)*foot;
      const liftOff=p.move?.land==null?0:p.move.air;
      // Both skates leave the surface. The trail ends under the takeoff
      // and a short fan of ice starts on the first contact after landing.
      const landing=p.move?.land;
      const sprayPower=landing>=0 && landing!=null ? max(0,1-landing/.29) : 0;
      for(let n=0;n<48;n++){
        const f=n/47, theta=p.a-(f*7.6)/p.r;
        const lift=sin(u-6.5*f)*foot, offset=foot*(.15+.16*max(0,-lift));
        for(let side=0;side<2;side++){
          let k=n*2+side;
          const rad=p.r+offset+(side-.5)*(.163+f*.15+speed*.18);
          xyz[k*3]=rad*cos(theta);xyz[k*3+1]=.012;xyz[k*3+2]=rad*sin(theta);
          t[k*4]=side*2-1;t[k*4+1]=(1-f)**1.4;t[k*4+2]=(.74+.26*lift)*(1-ease(liftOff*4)*(1-ease(f)));
        }
      }
      ribbon.geometry.attributes.position.needsUpdate=true;
      ribbon.geometry.attributes.param.needsUpdate=true;
      for(let n=0;n<62;n++){
        const idx=serial++*4, flight=(elapsed*2.45+vel[idx])%1;
        const j=vel[idx+1],k=vel[idx+2];
        const weight=clamp(-.19+sin(u-2.38*flight+1.35)*foot*1.15);
        const angle=p.a-(.1+flight*(1.35+2.2*k))/p.r;
        const r=p.r+foot*(.17+.13*max(0,-wing)+flight*(.24+j*.78));
        const plume=(1-ease(liftOff*3))*(1.26+speed+sprayPower*2.3);
        bead.setXYZ(serial-1,r*cos(angle),.035+flight*(1-flight)*plume*k*weight,r*sin(angle));
      }
    }
    bead.needsUpdate=true;
  }
  // A z-up Blender move is resampled at the film clock, even on 30 Hz hardware.
  const normal=new T.Vector3(),tangent=new T.Vector3(),aim=new T.Vector3(),centre=new T.Vector3();
  const local=new T.Vector3(),up=new T.Vector3(0,1,0);
  let smoothGap=0,lastShot='',pose,transition;
  function setup(rig,t) {
    const {shot,time:s,passing,leader}=rig;
    const film=rig.crane!=null;
    const time=film?rig.crane:s;
    const duel=rig.faceOff, isGoal=rig.remaining<=2;
    const diff=rig.difference||0;
    const speed=1-Math.exp(-Math.min(.11,Math.max(0,rig.dt))*7.4);
    smoothGap=film || duel ? 0 : shot!==lastShot ? diff : smoothGap+(diff-smoothGap)*speed;
    lastShot=shot;
    const delta=smoothGap, wide=shot==='wide', bird=shot==='overhead';
    let a=rig.arc||0,distance=6.71,angle=0,alt=1.65,roll=0,fov=37;
    let split=1.41,advance=clamp(abs(delta)*.17)*Math.sign(delta)*1.1;
    let targetHeight=.84,centerY=351;

    const u=ease(time/3.8);
    if(film) {
      const k=clamp(time*60/339)*339, i=Math.floor(k);
      const p=data.crane[i], q=data.crane[min(339,i+1)];
      const pose=p.map((v,n)=>v+(q[n]-v)*(k-i));
      a=pose[0];camera.position.set(...pose.slice(1,4));angle=pose[4];
      roll=-.105*sin(PI*ease(time/4.6));
      centerY=327+36*ease(time/3.44);
      fov=50-15*ease(time/4.61);split=1.35;advance=0;
    } else if(rig.crossing!=null) {
      const u=rig.crossing, reach=rig.lunge, rise=ease((u-2.35)/2.2);
      // Pull alongside the line, follow the blade extension, then crane up.
      advance=0;split=1.16; angle=1.51-.56*reach-.63*rise;
      distance=7.05-.45*reach+1.83*rise;
      alt=7.64-4.36*reach+5.31*rise;roll=-.055*reach;
      fov=41+rise*5;centerY=296-12*reach;targetHeight=.66;
    } else if(duel) {
      const rush=ease(time/.85);
      distance=6.84-rush*.91;angle=.045*sin(time*2.15);alt=1.24-.32*rush;
      split=1.34;advance=0;centerY=368;fov=37;
    } else if(passing) {
      const cross=ease((time-.12)/1.18), sweep=sin(PI*ease(time/1.31));
      const finish=ease((time-1.19)/1.32);
      advance=(leader===0?1:-1)*(-.74+cross*2.08);
      angle=.035+1.07*sweep+.13*finish;
      alt=1.16+5.35*sweep-.43*finish;
      distance=6.27+.98*sweep-.12*finish;
      roll=-.13*sweep+.074*sin(time*2.8)*finish;
      split=1.27+.085*sweep;centerY=349+10*finish-21*sweep;fov=39+5.35*sweep;
    } else if(shot==='trail'){
      // A travelling reverse angle. Frame the ribbons as the pair bank away
      // from the camera. Never swap the red and blue lanes on the score strip.
      angle=2.87-.29*u; alt=3.6-1.96*u;distance=7.9-.8*u;
      split=1.46;advance*=.72;roll=-.051+.092*u;fov=40;centerY=320;
    } else if(shot==='crane'){
      // Swing out over the stands without losing either blade behind a rail.
      angle=.24+.92*u; alt=2.8+7.7*u;distance=8.4-3.1*u;
      split=1.36;advance*=.72;roll=.07-.16*u;fov=42;centerY=345-20*u;
    } else if(shot==='blades'){
      const pull=ease(time/2.8);
      angle=-.33+.37*pull;alt=.33+.35*pull;distance=6.4-1.22*pull;
      advance*=.42;split=1.28;fov=36;roll=.044-.058*pull;centerY=358;
    } else if(bird){
      angle=1.57;alt=isGoal?9.1:10.2-u*2.85;distance=isGoal?3.77:4.9;
      split=1.13; advance=Math.sign(delta)*min(1.77,abs(delta)*.55);
      fov=39;roll=isGoal?0:-.075+.14*u;centerY=isGoal?295:322;
    } else if(wide){
      angle=1.18+.29*sin(time*.76);
      alt=4.6+.95*cos(time*.75);distance=8.45+.35*sin(time*.8);
      advance=Math.sign(delta)*min(1.95,.54*abs(delta));
      roll=.048*sin(time*.92);centerY=326;split=1.23;fov=41;
    } else if(shot==='rail'){
      angle=.5-.68*u;alt=.41+.84*u;distance=7.65-1.55*u;
      fov=36;roll=.069-.095*u;split=1.38;centerY=355;
    } else if(shot==='chase'){
      angle=.06+.35*sin(1.48*time);
      distance=5.99+.63*sin(time*1.7);roll=-.066*sin(time*1.48);
      alt=1.85-.9*sin(time*1.44);split=1.34;fov=39;centerY=359;
    } else if(shot==='approach'){
      angle=-.31+.61*u;alt=2.25-1.64*u;distance=8.53-2.83*u;
      roll=-.057+.113*u;split=1.4;centerY=358;
    } else{
      angle=.17*sin(time*.83);alt=1.44+.36*cos(time*.75);
      distance=6.78-.76*u;roll=-.027*cos(time*1.07);
    }
    // Leave headroom above the jump and keep the lens at ice level.
    const trick=rig.trick;
    if (trick) {
      const {kind,u:clock}=trick;
      const air=max(...trick.moves.map(m=>m.air));
      if(kind==='clash'){
        const impact=sin(PI*clamp((clock-.59)/.39));
        const gather=ease(clock/.54)-ease((clock-.58)/.32);
        angle=.026*sin(clock*6);
        split=1.53-.135*gather+.11*air;
        alt=1.18-.33*air;
        distance=6.86-.62*gather+.52*impact;
        centerY=378+34*air;
        roll=.018*impact*sin((clock-.59)*30);
        // Keep both skaters at equal depth on a tie. All five lenses land
        // on the same two-shot before the optional second exchange.
        const mix=1-ease((clock-.88)/.52);
        const throwIn=ease(clock/.64);
        if(trick.play==='orbit'){
          alt+=mix*(5.35-1.68*throwIn);
          distance+=mix*1.12;
          roll-=mix*.098*cos(PI*throwIn);
          split+=mix*.35;
          centerY-=mix*36;
        }else if(trick.play==='leap'){
          alt-=mix*.72; distance+=mix*(1.03-.52*throwIn);
          centerY+=mix*(54*air+12);
          split+=mix*.27;
        }else if(trick.play==='frost'){
          alt+=mix*(.7+6.95*throwIn);
          distance-=mix*1.78*throwIn;
          split+=mix*.29;
          centerY-=mix*51*throwIn;
        }else if(trick.play==='comet'){
          alt+=mix*2.51*(1-throwIn);
          distance+=mix*(1.04-1.67*throwIn);
          centerY+=mix*28*air;
          fov+=mix*1.4;
        }
        const unfold=ease((clock-1.09)/.81);
        const lock=ease((clock-2.61)/.75);
        const recoil=ease((clock-3.39)/.36);
        const recover=ease((clock-4.08)/.96);
        const pose=unfold-recover;
        // Dolly out for the two different attacks. Roll only on contact.
        const hand=trick.alternate ? 1 : -1;
        angle+=hand*.195*sin((clock-1.05)*3.07)*pose*(1-lock);
        split+=.38*pose-.23*(lock-recoil);
        distance+=1.33*pose-1.47*(lock-recoil);
        alt+=(.83+.6*cos((clock-1.54)*3.07))*pose-.73*(lock-recoil);
        centerY+=23*pose;
        fov+=2*pose;
        roll+=hand*(.046*pose*sin(clock*3.13)+.034*trick.burst*sin(24*(clock-3.4)));
      } else if(kind==='vault'||kind==='spiral'){
        const move=ease(clock/1.68);
        angle=(.5-move)*(kind==='vault'?1.07:-1.26);
        split=1.34;
        distance=7.71-1.18*move;
        alt=1.18-.72*air;
        roll=.047*sin(clock*3.71)*air;
        centerY=359+61*air;
        fov=37+2.75*air;
      } else if(kind==='pass'){
        // All paths cross on the true reversal and keep the same lead.
        const sweep=sin(PI*ease(clock/1.31));
        const exit=ease((clock-1.14)/1.18);
        if(trick.play==='bank'){
          angle=.28-.8*sweep+.27*exit;
          distance=7.8-1.28*exit; alt=.48+1.45*sweep;
          roll=.095*sweep;fov=38;
        }else if(trick.play==='flyby'){
          angle=1.36-.96*exit;alt=7.98-6.9*exit;
          distance=6.7+.75*sweep;roll=.064-.15*exit;
          centerY=324+25*exit;
        }
        distance+=1.21*air;
        centerY+=66*air;
        fov+=2.64*air;
        alt+=.37*air;
      } else if(kind==='dash'){
        const dash=trick.moves[0].dash;
        distance+=.95*dash;
        fov+=3*dash;
        angle*=1-.92*dash;
      }
    }
    // Blend in the track's moving frame, so the action keeps travelling
    // forward during a camera change. A tie takes priority over normal coverage.
    if(film || !rig.numbers) pose=transition=null;
    else {
      const id=trick?.kind || (duel ? 'tie' : passing ? 'pass' : shot);
      if(pose && pose.id!==id){
        // Switch from the reverse on a cut. Travelling through a side-on view
        // of both lanes at skate height would hide the second racer.
        const reverse=pose.id==='trail'||id==='trail'||id==='line';
        transition=reverse ? null : {from:pose.values,time:t,duration:duel?.19:passing?.32:.58};
      }
      let values=[angle,alt,distance,roll,fov,split,advance,targetHeight,centerY];
      if(transition){
        const alpha=ease((t-transition.time)/transition.duration);
        values=values.map((x,i)=>transition.from[i]+(x-transition.from[i])*alpha);
        if(alpha>=1)transition=null;
        [angle,alt,distance,roll,fov,split,advance,targetHeight,centerY]=values;
      }
      pose={id,values};
    }
    normal.set(cos(a),0,sin(a)); tangent.set(-sin(a),0,cos(a));
    centre.copy(normal).multiplyScalar(13.4);
    if(!film) camera.position.copy(centre).addScaledVector(normal,-distance*sin(angle)).addScaledVector(tangent,distance*cos(angle)).setY(alt);
    aim.copy(centre);aim.y=targetHeight;
    camera.fov=fov;camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=centerY/450-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.up.copy(up);camera.lookAt(aim);camera.rotateZ(roll);camera.updateMatrixWorld();
    const paths=rig.positions.map((p,i)=>{
      const sign=i?1:-1, phase=p.phase;
      const r=13.4+sign*split+.091*sin(phase-.25)*(1-(rig.lunge||0));
      const theta=a-sign*advance/r;
      const pos=new T.Vector3(r*cos(theta),0,r*sin(theta));
      const move=trick?.moves[i];
      pos.toArray(marks,i*3);
      const ice=pos.clone().project(camera);
      p.iceY=450-450*ice.y;
      p.iceX=800+800*ice.x;
      if(move) {
        pos.y=move.height;
        marks[i*3+1]=move.height;
      }

      local.copy(camera.position).sub(pos);
      const heading=-theta;
      // On the reverse angle keep the head aligned with the forward stride.
      const side=shot==='trail' ? 0 : Math.atan2(local.dot(normal),local.dot(tangent));
      const pitch=Math.atan2(alt-.81,Math.hypot(local.x,local.z));
      p.skate={pos,heading,side,pitch};
      const screen=pos.clone().project(camera);
      const h=pos.clone().setY(1).project(camera).y;
      p.x=800+800*screen.x;p.y=450-450*screen.y;p.size=max(.65,(h-ice.y)*4.5);
      p.depth=0;
      return {a:theta,r,move};
    });
    rig.bank=.163+.042*cos(a*2.33)+.036*rig.drive;
    rig.pitch=Math.atan2(alt-.84,distance);
    rig.yaw=-a-angle;rig.face=-a;
    floor.material.uniforms.finish.value=rig.lineAngle ?? a+(.184+min(abs(advance),1.25)*.053+(isGoal&&rig.remaining===1?-.035:0));
    floor.material.uniforms.banner.value=Number(isGoal&&!film);
    carve(rig.positions[0].phase,t,paths,rig.drive||0);
    return camera;
  }
  // The stage is revealed only after the desk has received the committee's
  // confirmation and finished its three-beat drumroll. No prediction here.
  const gala=new T.Group();
  field.add(gala);
  const crowns=[];
  function goldShape(g,colour) {
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(colour).convertSRGBToLinear()}));
    gala.add(m);return m;
  }
  // Four instanced arcs instead of a hundred separate lamp draws per pass.
  const lampGeometry=new T.SphereGeometry(.028,6,4);
  const lampMaterial=new T.MeshBasicMaterial({color:new T.Color(0xfff2c6).convertSRGBToLinear()});
  const matrix=new T.Matrix4();
  for(let j=0;j<4;j++) {
    const radius=2.05+j*.245;
    const hoop=goldShape(new T.TorusGeometry(radius,j===0?.024:.009,6,128,Math.PI),j===1?0xf1ae41:0xffdf94);
    hoop.position.set(0,.04,-.87-j*.31);crowns.push(hoop);
    const pins=new T.InstancedMesh(lampGeometry,lampMaterial,25);
    for(let k=0;k<=24;k++){
      const a=PI*k/24;
      pins.setMatrixAt(k,matrix.makeTranslation(cos(a)*radius,sin(a)*radius,0));
    }
    pins.frustumCulled=false;
    hoop.add(pins);
  }
  const haloP=[],haloC=[];
  for(let j=0;j<4;j++)for(let k=0;k<=24;k++){
    const a=PI*k/24;
    haloP.push(cos(a)*(2.05+j*.245),.04+sin(a)*(2.05+j*.245),-.87-j*.31);
    haloC.push(k/24,j,1,.72);
  }
  const shines=points(haloP,haloC,'size*=.71+.32*cos(param.x*23.+clock*3.+param.y);',
    'gl_FragColor=vec4(1.,.53,.12,.66*exp(-d*5.3));',true);
  gala.add(shines);
  const beam=new T.BufferGeometry(),fans3=[],col=[];
  for(let i=0;i<22;i++){
    const side=i%2?1:-1, u=(i>>1)/10;
    const x=side*(1.42+u*4.2),z=-2.5+u*.84;
    fans3.push(x,0,z,x-.24,5.4,z,x+.24,5.4,z);
    for(const a of [1,0,0]) col.push(a,u,side);
  }
  beam.setAttribute('position',new T.Float32BufferAttribute(fans3,3));
  beam.setAttribute('spread',new T.Float32BufferAttribute(col,3));
  const fan=new T.Mesh(beam,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,uniforms:{clock},
    vertexShader:`uniform float clock; attribute vec3 spread; varying vec3 c;
      void main(){vec3 p=position;c=spread;
        p.x+=spread.z*p.y*(.22+.43*sin(1.44*clock+spread.y*3.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 c;void main(){
       gl_FragColor=vec4(mix(vec3(1.,.66,.19),vec3(.16,.54,1.),step(.63,fract(c.y*4.))),.32*c.x*c.x);
     }`}));
  gala.add(fan);
  function awardCamera(rig,t) {
    const u=rig.age, together=rig.salute ?? (rig.curtain==null ? 0 : 1);
    const lift=ease(u/.92),high=ease(u/2.8);
    const mix=(a,b)=>a+(b-a)*together;
    const yaw=mix(.53*(1-high)-.089*sin(u*.84),.036*sin(u*.91));
    const distance=mix(6.88-1.26*high+.26*sin(u*1.24),6.55-.45*sin((u-8)*1.15));
    const h=mix(2.85-1.58*high+.26*sin(u*1.45),1.56);
    const stageY=.135*lift*(1-together);
    const focusY=.83+stageY;
    const x=13.4,z=0;
    gala.position.set(x,0,z);
    gala.rotation.y=.57*yaw;
    crowns.forEach((c,i)=>c.scale.y=.07+.93*ease((u-.06*i)/.88));
    camera.fov=36;camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=mix(319+96*(1-lift),335)/450-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.position.set(x+distance*sin(yaw),h,z+distance*cos(yaw));
    camera.lookAt(x,focusY,z);camera.updateMatrixWorld();
    const elevation=Math.atan2(h-focusY,distance);
    rig.pitch=elevation;rig.yaw=yaw;
    for(let i=0;i<2;i++){
      const p=rig.positions[i];
      const lead=i===rig.leader, lane=1.59-.805*(rig.five||0);
      const r=(i?1:-1)*mix(lead?0:7.6,lane);
      const pos=new T.Vector3(x+r,lead ? stageY : 0,z);
      if(p.size>0)pos.toArray(marks,i*3);
      p.podium={yaw,pos,elevation,lift:1-together};
    }
    return camera;
  }
  function prepare(rig,t){
    const enabled=!!(rig.inBowl||rig.crane!=null||rig.court);
    bowl.visible=enabled;
    if(!enabled){lastShot='';pose=transition=null;return null;}
    clock.value=t;party.value=rig.court?1:0;
    const vibe=rig.court ? null : rig.festival;
    act.value.set(vibe?.aurora||0,vibe?.spires||0,vibe?.sprint||0,vibe?.duel||0);
    shock.value=max(rig.trick?.burst||0, rig.trick?.contact||0);
    const beat=rig.inBowl && rig.pulse>=0 && rig.pulse<1 ? rig.pulse : -1;
    const pass=rig.passing ? sin(PI*clamp(rig.time/2.5)) : 0;
    wavefront.value.set(beat,rig.side===0||rig.side===1 ? rig.side : .5,pass,
      rig.inBowl&&rig.remaining<=5 ? ease((6-rig.remaining)/3) : 0);
    crystals.visible=!!(act.value.y||act.value.w);
    gala.visible=!!rig.court;
    for(const l of trails)l.ribbon.visible=!gala.visible;
    spray.visible=!gala.visible;
    if(gala.visible){
      floor.material.uniforms.banner.value=0;
      count.value=63;
      return awardCamera(rig,t);
    }
    count.value=Math.floor(63*clamp(rig.fraction||0)+.0001);
    return setup(rig,t);
  }
  // The virtual reflected camera sees only world geometry. Score and captions are DOM.
  const plate=new T.WebGLRenderTarget(800,450,{stencilBuffer:false});
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1),lens=new T.Scene();
  const focus=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{taps:{value:12},image:{value:plate.texture},aperture:{value:.8},clock:{value:0}},
    vertexShader:`varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D image; uniform int taps; uniform float clock,aperture;varying vec2 uvp;
      void main(){
        vec2 uv=uvp;
        vec3 c=texture2D(image,uv).xyz;
        vec2 texel=vec2(1./800.,1./450.);
        vec3 glow=vec3(0.);
        float weight=1.;
        for(int j=0;j<12;j++) {
          if(j>=taps)break;
          float a=2.39996*float(j);
          vec2 disk=vec2(cos(a),sin(a))*sqrt(float(j)+.31);
          vec3 l=texture2D(image,uv+texel*disk*aperture*1.52).rgb;
          float hot=smoothstep(.36,1.,max(l.r,l.b));
          float w=1.+.95*hot;
          c+=w*l;weight+=w;
          glow+=l*hot*hot;
        }
        c/=weight;
        vec2 p=uv-vec2(.5,.64);
        c=c*vec3(.87,.92,1.03)+.022*glow*(12./float(taps))+vec3(.006,.02,.038);
        c*=1.-.56*dot(p,p);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const quad=new T.PlaneGeometry(2,2);
  lens.add(new T.Mesh(quad,focus));
  function draw(rig){
    const size=resolution.value;renderer.getDrawingBufferSize(size);
    const low=size.x<960;
    if((plate.width===800)===low){
      plate.setSize(low?480:800,low?270:450);
      target.setSize(low?320:512,low?180:288);
    }
    const old=renderer.getRenderTarget();
    const clear=renderer.autoClear;
    // The viewpoint moves inside the rail. Background and bokeh are rendered
    // to a separate plate. Faces, marks, skates and scores retain native focus.
    const focal=rig.court?1.12:rig.faceOff?.49:rig.shot==='overhead'?.17:rig.shot==='wide'?.31:rig.shot==='blades'?.91:.41;
    focus.uniforms.aperture.value=rig.crane!=null?.18+.62*ease(rig.crane/4.2):focal;
    focus.uniforms.clock.value=clock.value;
    focus.uniforms.taps.value=rig.detail<=.5?5:rig.detail<=.75?8:12;
    const oldColor=renderer.getClearColor(new T.Color()),oldAlpha=renderer.getClearAlpha();
    renderer.setClearColor(0x071732,1);
    const f=1/(2*Math.tan(camera.fov*PI/360));
    field.scale.y=actors.scale.y=-1;
    // Tiny hairs are sub-pixel in the reflected pass. Keep the solid silhouette.
    camera.layers.disable(1);
    mirror.value=-1;floor.visible=false;flakes.visible=false;
    for(const l of trails)l.ribbon.visible=false;
    scale.value=target.height*f;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(old);
    field.scale.y=actors.scale.y=1;
    camera.layers.enable(1);
    mirror.value=1;
    actors.visible=false;spray.visible=false;gala.visible=false;
    renderer.setRenderTarget(plate);scale.value=plate.height*f;
    renderer.render(scene,camera);
    renderer.setRenderTarget(old);
    renderer.render(lens,screen);
    renderer.autoClear=false;
    renderer.clearDepth();
    crystals.visible=false;
    actors.visible=true;grandstand.visible=false; crowd.visible=false; haze.visible=false;
    floor.visible=true;flakes.visible=true;spray.visible=!rig.court;gala.visible=!!rig.court;
    for(const l of trails)l.ribbon.visible=!rig.court;
    scale.value=size.y*f;
    renderer.render(scene,camera);
    renderer.autoClear=clear;grandstand.visible=true;crowd.visible=true;haze.visible=true;
    renderer.setClearColor(oldColor,oldAlpha);
  }
  return {prepare,draw,dispose(){
    for(const hoop of crowns)hoop.children[0].dispose?.();
    target.dispose();plate.dispose();quad.dispose();focus.dispose();frost.dispose();
  }};
};
