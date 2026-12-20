/* The winter broadcast has a stage, a comic close-up and an awards ceremony.
   Art only. Never read the room, retain scores or infer a winner here. */
window.createWinterShow = function () {
  'use strict';
  const TAU = 2 * Math.PI;
  const { sin, cos, min, max, PI } = Math;
  const frac = n => n - Math.floor(n);
  const sat = n => max(0, min(1, n));
  const ease = n => 1 - (1 - sat(n)) ** 3;
  const fade = n => .5 - .5*cos(PI*sat(n));
  const campus = new Image();
  campus.src = 'winter-night.jpg';

  // Small, pre-rendered lenses. Reusing them avoids per-spark gradients.
  function lens(rgb) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 112;
    const c = sprite.getContext('2d');
    const l = c.createRadialGradient(56,56,0,56,56,56);
    for (const [d,a] of [[0,1],[.05,.95],[.15,.48],[.4,.16],[.74,.039],[1,0]])
      l.addColorStop(d, 'rgba('+rgb+','+a+')');
    c.fillStyle = l;
    c.fillRect(0,0,112,112);
    return sprite;
  }
  const mint = lens('96,255,237'), ice = lens('123,179,255');
  const sun = lens('255,177,51'), pearl = lens('255,251,226');
  function glow(c,s,x,y,w,h,power=1) {
    const alpha=c.globalAlpha;
    c.globalAlpha=alpha*sat(power);
    c.drawImage(s,x-w/2,y-h/2,w,h);
    c.globalAlpha=alpha;
  }
  function star(c,x,y,r,color) {
    c.beginPath();
    for (let j=0;j<8;j++) {
      const a=PI*j/4;
      const d=(j%2?.265:1)*r;
      c.lineTo(x+d*cos(a),y+d*sin(a)*1.22);
    }
    c.closePath();
    c.fillStyle=color; c.fill();
  }
  function wash(c,colors,top=0,bottom=900) {
    const grad=c.createLinearGradient(0,top,0,bottom);
    for (const [offset,col] of colors) grad.addColorStop(offset,col);
    c.fillStyle=grad;c.fillRect(0,top,1600,bottom-top);
  }
  function ray(c,x,y,x2,y2,width,color) {
    const grad=c.createLinearGradient(x,y,x2,y2);
    grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=grad;
    c.beginPath();c.moveTo(x-1,y);c.lineTo(x2-width,y2);c.lineTo(x2+width,y2);
    c.lineTo(x+1,y);c.fill();
  }
  function stars(c,t,n,depth) {
    c.save(); c.globalCompositeOperation='lighter';
    for(let j=0;j<n;j++){
      const x=frac(j*.6180339)*1600, y=frac(j*j*.73642+.052)*depth;
      const r=(.69+.45*cos(t*1.7+j))*(j%9?1.58:4.5);
      if(j%9) {
        c.fillStyle='#e9fcffc7'; c.fillRect(x,y,r,r);
      } else {
        glow(c,ice,x,y,r*15,r*14,.7); star(c,x,y,r,'#fffde9');
      }
    }
    c.restore();
  }
  function snow(c,t,n,depth){
    c.save();
    for(let j=0;j<n;j++) {
      const z=frac(j*.6147),r=.72+z*z*z*4.4;
      const x=frac(.2+j*.36+j*j*.7347+t*(.003+.009*z))*1700-50+12*sin(t*1.7+j);
      const y=frac(.613*j+t*(.026+.115*z))*depth;
      c.globalAlpha=.24+.47*sin(j+1.8*t)**2;
      if (r>3.9) glow(c,pearl,x,y,r*6,r*6);
      else {c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle='#eaf8ff';c.fill();}
    }
    c.restore();
  }
  function ribbon(c,t,side,strength) {
    c.save();
    c.globalCompositeOperation='lighter';
    c.translate(800,0); c.scale(side,1);
    for (let j=0;j<3;j++) {
      const shift=sin(t*.46+j*.3)*52;
      const band=c.createLinearGradient(0,26,0,480);
      band.addColorStop(0,'#58feff00');band.addColorStop(.62,'#4ffffc41');
      band.addColorStop(.9,'#7383ff09');band.addColorStop(1,'#68b7ff00');
      c.fillStyle=band; c.globalAlpha=strength/(1+j);
      c.beginPath();
      c.moveTo(930,-10);
      c.bezierCurveTo(662,223+shift,515,124,235,0);
      c.lineTo(22,-80);
      c.bezierCurveTo(540,118+shift,497,450+j*44,940,242+shift);
      c.fill();
    }
    c.restore();
  }
  function opening(c,rig,t,quality) {
    const a=rig.age, drift=sin(t*.35);
    const pull=1.085-.062*fade(a/5)+.008*drift;
    c.save();
    c.translate(800,621); c.scale(pull,pull);
    c.fillStyle='#051631';c.fillRect(-820,-660,1640,960);
    if(campus.naturalWidth) c.drawImage(campus,-800,-723,1600,900);
    c.restore();
    wash(c,[[0,'#040d27c4'],[.4,'#04266023'],[.74,'#044ea410'],[1,'#03142e']]);
    for(const side of [-1,1]) ribbon(c,t,side,.96);
    stars(c,t,Math.round(154*quality),517);
    c.save();c.globalCompositeOperation='lighter';
    glow(c,mint,800,482,1210,303,.45);
    // The two arcs cross like the paths cut by two skaters.
    for(const dir of [-1,1]) {
      c.save(); c.translate(800,357);c.rotate(dir*-.187);
      const a0=dir===1 ? 0 : PI;
      for(let k=0;k<3;k++) {
        c.strokeStyle=['#d6faff78','#a2dfff41','#93b1ff21'][k]; c.lineWidth=k?.9:1.7;
        c.beginPath(); c.ellipse(0,0,573+16*k,166+14*k,0,a0-.56,a0+PI+.35);c.stroke();
      }
      const angle=a0+t*.59;
      const x=573*cos(angle),y=166*sin(angle);
      glow(c,dir===1?mint:sun,x,y,157,100,.85);
      star(c,x,y,9,'#fffbcc'); c.restore();
    }
    c.restore();
    // Frosted perches seat the skates against the distant snowy campus.
    for(const p of rig.positions) {
      c.save();c.translate(p.x,p.y+1);
      const rim=c.createLinearGradient(0,-26,0,29);
      rim.addColorStop(0,'#478ad452');rim.addColorStop(.42,'#80daffb0');rim.addColorStop(.56,'#4085c6bd');rim.addColorStop(1,'#07346c21');
      c.fillStyle=rim;
      c.beginPath();c.ellipse(0,3,201,27,0,0,TAU);c.fill();
      c.strokeStyle='#bffaff';c.lineWidth=2;c.beginPath();c.ellipse(0,2,201,27,0,0,PI);c.stroke();
      c.globalCompositeOperation='lighter';
      glow(c,mint,0,18,433,45,.69);
      c.restore();
    }
    c.save(); c.globalCompositeOperation='lighter';
    for(const p of rig.positions) {
      glow(c,ice,p.x,p.y,634,116,.75);glow(c,pearl,p.x,p.y,402,14,.46);
    }
    glow(c,sun,800,621,320,135,.6);
    c.restore();
    snow(c,t,Math.floor(118*quality),710);
  }
  // Ice shards are emitted at blade height. A fast outer skate gives
  // a wider, brighter fan. Draw behind the racers to protect the bibs.
  function spritz(c,rig,t,q){
    if(rig.noMotion)return;
    c.save();
    c.globalCompositeOperation='lighter';
    rig.positions.forEach((p,i)=>{
      const side=i?1:-1, reach=rig.faceOff?1.2:.87;
      const wind=rig.shot==='chase'||rig.shot==='rail'?-1:side;
      const push=.74+.32*sin(p.phase+.7)**2;
      const x=p.x+p.size*22*wind,y=p.y;
      glow(c,pearl,x,y-9,198*reach,40,.56*push);
      for(let j=1;j<235*q;j++) {
        const h=frac(j*.13657), u=frac(t*(1.46+h*1.69)+j*.676);
        const vx=(33+264*frac(j*.797))*wind*reach;
        const vy=(9+107*h*h+35*p.energy)*reach*push;
        const px=x+vx*u,py=y-4*u*(1-u)*vy-u*(24+62*frac(j*.31));
        const size=(1+frac(j*.24)**5*5)*(1-u*.63);
        c.globalAlpha=(1-u)*.86;
        c.fillStyle=j%6?'#c9dfff':'#ffcd94';
        c.fillRect(px,py,size*1.6,size);
        if(j%12===0) glow(c,pearl,px,py,size*10,size*9,c.globalAlpha*.48);
      }
    });
    c.restore();
  }
  function faceOff(c,rig,t,quality) {
    // Equal scale and identical finish line. Pull the camera up to both faces.
    wash(c,[[0,'#04102e65'],[.5,'#03133400'],[1,'#05255822']],0,600);
    c.save();
    c.globalCompositeOperation='lighter';
    for (let j=0;j<65*quality;j++){
      const u=frac(j*.83+t*.85), x=800+(j%2?1:-1)*u*895;
      const y=441+184*frac(j*.571);
      c.fillStyle='#c1e4ff55';c.fillRect(x,y,7+u*63,1.3);
    }
    glow(c,pearl,800,358,1400,21,.64);
    c.restore();
    spritz(c,rig,t,quality);
  }
  // A quiet, indefinite hold. No implied deadline or winner before approval.
  function audit(c,t,q){
    wash(c,[[0,'#021333e0'],[.68,'#092b55f5'],[1,'#0c3562']],0,635);
    stars(c,t,52,500);
    c.save();
    c.globalCompositeOperation='lighter';
    for(const dir of [-1,1]){
      for(let j=0;j<16*q;j++){
        const p=frac(t*.26+j*.391);
        const x=800+dir*(106+690*(1-p)**2);
        const y=297+121*sin(j*2.39+1.8*p);
        glow(c,ice,x,y,11+22*p,7+22*p,.55*sin(p*PI));
      }
      glow(c,ice,800+dir*405,520,538,73,.48);
    }
    // Balanced blue and rose trails converge on the seal. They do not
    // encode a lead, even when the room is reopened during verification.
    for (const dir of [-1,1]) {
      const color=dir<0?'95,183,255':'255,122,154';
      const trace=c.createLinearGradient(800+dir*810,0,800+dir*115,0);
      trace.addColorStop(0,'rgba('+color+',0)');
      trace.addColorStop(.62,'rgba('+color+',.68)');
      trace.addColorStop(1,'rgba(220,240,255,0)');
      c.strokeStyle=trace;
      for(let band=0;band<5;band++){
        const y=300+sin(.74*t+band*.26)*138;
        c.globalAlpha=.92-.13*band;
        c.lineWidth=band===0?3:1.45;
        c.beginPath();
        c.moveTo(800+dir*820,y+band*44);
        c.bezierCurveTo(800+dir*506,140+band*22,800+dir*460,454+band*23,800+dir*110,304);
        c.stroke();
      }
    }
    c.globalAlpha=1;
    glow(c,ice,800,300,510,510,.39+.13*sin(2.3*t));
    c.restore();
  }
  // Pin number tags to the projected skaters at altitude, not to the frame.
  function glide(c,rig,t){
    const high=fade((rig.pitch-.41)/.38);
    if(high<.01 || rig.faceOff || !rig.numbers || rig.crossing!=null)return;
    c.save();c.globalAlpha=high;
    rig.positions.forEach((p,i)=>{
      const dir=p.iceX<260 ? 1 : -1;
      const x=min(1545,max(55,p.iceX+dir*172));
      const y=min(556,max(171,p.iceY-43));
      c.lineWidth=3;c.strokeStyle='#f7fbffdf';c.beginPath();
      c.moveTo(x,y);c.lineTo(p.iceX+dir*97,p.iceY-20);c.stroke();
      c.beginPath();c.arc(x,y,34,0,TAU);
      c.fillStyle=i?'#ae0c2a':'#0346b8';c.fill();c.stroke();
      c.font='900 45px Scoring,Arial';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#fff';c.fillText(String(rig.numbers[i]),x,y+2,51);
    });
    c.restore();
  }
  // Use the projected position, never the current leader, to tag the
  // actual recipient. For batch updates and corrections there is no tag.
  function credit(c,rig){
    const f=rig.pulse,i=rig.side;
    if(i<0 || !(f>=0 && f<1) || !rig.numbers) return;
    const p=rig.positions[i], other=rig.positions[1-i];
    const high=rig.pitch>.5;
    const side=p.iceX<other.iceX ? -1 : 1;
    const x=max(130,min(1470,p.iceX+side*(high?230:237)));
    const y=high ? min(578,max(213,p.iceY+55)) : min(573,max(236,p.iceY-87-36*ease(f)));
    if (Math.abs(x-other.iceX)<175 && y>other.iceY-294 && y<other.iceY+35) return;
    c.save();
    c.globalAlpha=fade(f/.13)*(1-fade((f-.65)/.35));
    c.translate(x,y); const k=.85+.15*ease(f/.2);c.scale(k,k);
    c.beginPath();
    if (c.roundRect) c.roundRect(-110,-31,220,62,31);
    else c.rect(-110,-31,220,62);
    c.fillStyle=i?'#a41336':'#064393';c.fill();
    c.lineWidth=2.5;c.strokeStyle='#ffffffda';c.stroke();
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
    c.font='900 36px Station, sans-serif';
    c.fillText(rig.numbers[i]+'번  +1표',0,1,180);c.restore();
  }
  function finish(c,u) {
    if(!(u>=0 && u<5.4))return;
    c.save();
    const impact=sin(PI*sat((u-1.32)/.83));
    if(impact>0) {
      c.globalCompositeOperation='lighter';
      glow(c,ice,800,355,940,155,.37*impact);
      for(let k=0;k<36;k++){
        const x=800+cos(k*2.4)*(185+u*271),y=300+190*sin(k*2.4);
        star(c,x,y,impact*(4+k%5),'#cbf7ff');
      }
      c.globalCompositeOperation='source-over';
    }
    const dim=fade((u-3.82)/.91)*(1-fade((u-4.76)/.62));
    c.globalAlpha=dim; c.fillStyle='#041533';c.fillRect(0,0,1600,610);
    c.globalAlpha=1-fade((u-3.31)/.76);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
    c.shadowColor='#051934';c.shadowBlur=15;c.font='900 59px Station, sans-serif';
    c.fillText('결승선 통과',800,74);c.restore();
  }
  function focus(c,rig,t,progress) {
    const a=fade((progress-.27)/.67),x=800,y=315;
    c.save();
    wash(c,[[0,'#020a21e9'],[.65,'#02091dda'],[1,'#030a20']],0,609);
    stars(c,t,62,530);
    c.globalAlpha=.24+.76*fade(progress/.54);
    c.save(); c.globalCompositeOperation='lighter';
    glow(c,sun,x,y,455+160*a,470+170*a,.25+.58*a);
    for (let i=0;i<3;i++) {
      const r=167+i*18 - a*37;
      const base= t*(i%2?-.44:.32)+i*1.32;
      for (let j=0;j<4;j++) {
        const angle=base+j*PI*.5;
        c.strokeStyle=i===1?'#f3d6a6a0':'#ffe89255'; c.lineWidth=i===1?3:1.2;
        c.beginPath();c.arc(x,y,r,angle,angle+1.19);c.stroke();
        glow(c,sun,x+r*cos(angle),y+r*sin(angle),46,46,.77);
      }
    }
    for (let j=0;j<96;j++) {
      const d=1-frac(t*(.31+.25*a)+.6183*j), angle=j*2.41;
      const r=133+472*d*d;
      const tx=x+r*cos(angle), ty=y+r*sin(angle);
      if(ty<52||ty>580)continue;
      c.globalAlpha=sin(PI*d)*.8;c.strokeStyle='#ffe19e';c.lineWidth=2;
      c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+22*cos(angle)*d,ty+22*sin(angle)*d);c.stroke();
    }
    c.restore();
    // The fracture advances in world order, so its branches never jitter.
    const spread=fade((progress-.39)/.54);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=.82;
    for(let j=0;j<12;j++){
      const theta=TAU*j/12+.12;
      const len=spread*(416+294*frac(3.65*j+.36));
      c.beginPath();c.moveTo(800,527);
      for(let k=1;k<=24;k++){
        const r=min(k*31,len),a=theta+.15*(frac(k*4.37+j*.23)-.5);
        const x=800+r*cos(a),y=527+r*sin(a)*.16;
        c.lineTo(x,y);
        if(k%4===0 && k*31<len){
          const l=min(len-k*31,91);
          c.lineTo(x+l*cos(a+.72),y+l*.19*sin(a+.72));c.moveTo(x,y);
        }
        if(k*31>=len)break;
      }
      c.lineWidth=9;c.strokeStyle='#ff9c272c';c.stroke();
      c.lineWidth=2.25;c.strokeStyle='#fff1a2c7';c.stroke();
    }
    c.translate(800,315);c.rotate(a*PI/3);
    glow(c,sun,0,0,230+200*spread,230+200*spread,.55);
    for(let j=0;j<6;j++){
      c.rotate(PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(97,0);
      for(const sign of [-1,1]){c.moveTo(52,0);c.lineTo(76,sign*28);}
      c.strokeStyle='#ffe399';c.lineWidth=5;c.stroke();
    }
    c.restore();
  }
  function burst(c,x,y,size,age,quality,cool) {
    if(age<=0||age>2.15)return;
    if (age<.4) {
      const h=y+ (1-ease(age/.4))*(562-y);
      glow(c,pearl,x,h,15,80);glow(c,sun,x,h+52,10,126,.8);
      return;
    }
    const u=(age-.4)/1.75, r=size*(1-(1-u)**4);
    glow(c,sun,x,y,size*3,size*2.2,.97*(1-u)**6);
    c.save();
    for (let layer=0;layer<3;layer++) {
      const n=Math.ceil((85-18*layer)*quality), length=1-layer*.225;
      c.strokeStyle=cool ? ['#5addff','#efeaff','#c2f8ff'][layer] : ['#ffb439','#fff1a7','#fffbe0'][layer];
      c.lineWidth=layer===2?1.65:2.35;
      c.globalAlpha=(1-u)**1.25;
      c.beginPath();
      for(let j=0;j<n;j++) {
        const a=TAU*j/n+.24*layer, f=length*(.86+frac(j*.6713)*.23);
        const d=f*r, tail=d*(.72+.21*u);
        const drop=size*u*u*.7;
        c.moveTo(x+tail*cos(a),y+tail*sin(a)+.68*drop);
        c.quadraticCurveTo(x+(tail+d)*.5*cos(a),y+(tail+d)*.5*sin(a)+.72*drop,
          x+d*cos(a),y+d*sin(a)+drop);
      }
      c.stroke();
    }
    c.restore();
  }
  // The darkened rink becomes a centre stage. Build it from the ice up;
  // the large concentric curves open out on the first beat of victory.
  function ceremony(c,rig,t,q) {
    const a=rig.age, settle=ease(rig.time/.88), bow=rig.curtain!==undefined;
    const h=493, radius=236+67*settle;
    wash(c,[[0,'#01091cf7'],[.42,'#071139d9'],[.78,'#073156ad'],[.91,'#17326c3c'],[1,'#051436b0']],0,621);
    stars(c,t,Math.floor(q*153),485);
    c.save();c.globalCompositeOperation='lighter';
    const rays=10;
    for(const side of [-1,1]){
      for(let j=0;j<rays;j++){
        const x=800+side*(122+j*60);
        const aim=x+side*(sin(t*.8+j*.142)*372+180);
        const wave=.5+.5*cos(j*.5-a*2.2);
        c.globalAlpha=(.2+.78*wave)*(bow?.56:.88);
        ray(c,x,h,aim,-115,29+j*4,j%3===0?'#7bcaffab':'#ffb036bb');
        glow(c,pearl,x,h,61,24,.91);glow(c,sun,x,h+34,49,176,.64);
      }
    }
    c.globalAlpha=1;
    glow(c,sun,800,h-29,1210,869,.91);
    glow(c,pearl,800,h,1540,38,.96);
    glow(c,sun,800,h,2010,82,.74);
    // Three expanding tiers, with individual lamps sweeping up the arch.
    const lift=settle*23;
    for(let ring=0;ring<4;ring++){
      const r=radius+ring*33;
      c.lineWidth=ring===0?6:2;
      c.strokeStyle=ring?'#ffdc907d':'#ffd78f';
      const end=PI*.489*ease((rig.time-.04*ring)/.9);
      for(const dir of [-1,1]){
        const from=dir===1?0:PI;
        c.beginPath();c.arc(800,h-lift,r,from,from-dir*end,dir===1); c.stroke();
        for(let j=0;j<20;j++){
          const angle=j*PI/40;
          if(angle>end)continue;
          const x=800+dir*r*cos(angle),y=h-lift-r*sin(angle);
          glow(c,sun,x,y,42,42,.36+.37*cos(j*.4+ring-a*3));
          if(!ring)glow(c,pearl,x,y,15,15,.98);
        }
        glow(c,pearl,800+dir*r*cos(end),h-lift-r*sin(end),90,88,.9);
      }
    }
    for (let j=0;j<6;j++) {
      const near=j<2;
      const x=[179,1390,399,1180,62,1520][j];
      const delay=[0,.14,.55,.65,1.2,1.35][j];
      const tick=a-delay;
      if(tick>=0 && !bow && a<8 && !rig.noMotion)
        burst(c,x,[175,195,285,321,357,374][j],near?210:159,tick%3.5,q,j===2||j===3);
    }
    if(!bow) {
      for(const dir of [-1,1]){
        for(let k=0;k<2;k++){
          const x=800+dir*(394+k*300);
          const fire=1-fade((a-1.33)/1.55);
          if(!fire)continue;
          glow(c,sun,x,h,156,86,fire);
          c.lineWidth=2.3;
          for(let i=0;i<46*q;i++){
            const u=frac(a*1.49+i*.636),v=frac(i*.9382);
            const px=x+dir*(v-.32)*u*189,py=h-u*(210+410*frac(i*.761))+300*u*u;
            c.globalAlpha=fire*(1-u*u);c.strokeStyle=i%2?'#ffec9f':'#ff9e3d';
            c.beginPath();c.moveTo(px,py);c.lineTo(px-dir*(v-.32)*9,py+15*(1-u));c.stroke();
          }
          c.globalAlpha=1;
        }
      }
    }
    c.restore();
  }
  function celebrate(c,rig,t,q) {
    const {age,curtain}=rig;
    c.save();
    if(rig.court && curtain===undefined) {
      c.save();c.globalCompositeOperation='lighter';
      for(let k=0;k<6;k++){
        const x=[135,1440,385,1195,104,1500][k];
        const y=[236,162,136,267,385,364][k];
        const phase=age-[.06,.23,2.05,2.32,1.45,1.12][k];
        if(phase>0 && age<8)burst(c,x,y,k<2?226:166,phase%3.71,q,k===2||k===5);
      }
      glow(c,sun,800,547,1150,86,.42);
      if(age<2){
        for(const side of [-1,1]){
          const x=800+side*346;
          glow(c,sun,x,538,326,256,.91*(1-age/2));
          for(let n=1;n<=42*q;n++){
            const f=frac(n*.37+age*1.4);
            const px=x+side*f*(74+115*frac(n*.942)),py=538-f*(240+399*frac(n*.61))+280*f*f;
            c.strokeStyle=n%3?'#ffed9c':'#ffd773';
            c.globalAlpha=(1-f)*(1-age/2);
            c.lineWidth=2.8;
            c.beginPath();c.moveTo(px,py);c.lineTo(px-side*8,py+16);c.stroke();
          }
          c.globalAlpha=1;
        }
      }
      c.restore();
    }
    if(curtain!==undefined){
      const u=sat((curtain-1.16)/.69);
      if (u>0 && u<1) {
        c.globalCompositeOperation='lighter';
        glow(c,sun,800,347,238,208,1-u);
        for(let j=0;j<15;j++){
          const a=j*2.4, r=33+144*ease(u);
          star(c,800+cos(a)*r,347+sin(a)*r,(j%2?12:8)*sin(PI*u),'#ffe68a');
        }
      }
    } else {
      for (let j=0;j<165*q;j++) {
        const v=frac(age*(.2+.11*frac(j*.386))+j*.769);
        const x=65+frac(j*.613)*1470+sin(t*2+j)*60;
        const y=-20+632*v;
        if(Math.abs(x-800)<(age<2?410:192) || y<85)continue;
        c.save();c.translate(x,y);c.rotate(j+t*2.4);
        c.fillStyle=['#ffc149','#ffe197','#defdff','#78bafa'][j%4];
        c.fillRect(-3,-6,8,(j%4===0?23:15)*sin(t*4+j)); c.restore();
      }
      if(age>=2)for(let i=0;i<12;i++){
        const u=frac(t*.51+i*.33);
        const x=800+(i%2?1:-1)*(162+134*frac(i*.714)),y=440-u*283;
        star(c,x,y,(10+i%4*3)*sin(PI*u)**3,'#ffefa2');
      }
    }
    c.restore();
  }
  function straight(c,rig,t,q){
    const travel=rig.time;
    const x=rig.leader===0?0:1600;
    c.save(); c.globalCompositeOperation='lighter';
    const w=rig.passing ? rig.drive : .36;
    for(let k=0;k<18*q;k++){
      const u=frac(travel*(.69+.513*frac(k*.4861))+k*.414);
      const x=1890-2630*u, y=503+96*frac(k*.381);
      const span=180+306*frac(k*.388);
      c.globalAlpha=sin(u*PI)*(.29+.33*w);
      glow(c,k%2?ice:pearl,x,y,span,4+9*frac(k*.42),.8);
    }
    glow(c,ice,x,426,520,642,.22+.5*w);
    c.restore();
  }
  // Ink-like action strokes are drawn after the 3D pass. Hand anchors
  // follow the pose, so the energy leaves the mittens at any screen size.
  function duelEffects(c,rig,q) {
    const {kind,u,moves,alternate}=rig.trick;
    const skaters=rig.positions;
    const gate=(t,a,b,c,d)=>fade((t-a)/(b-a))*(1-fade((t-c)/(d-c)));
    const color=['#42daff','#ff567d'];
    c.save();
    c.beginPath();c.rect(0,110,1600,540);c.clip();
    c.lineCap='round';
    const flare=(x,y,r,phase,i)=>{
      c.save();c.translate(x,y);c.rotate(phase);
      glow(c,i?sun:ice,0,0,r*6,r*6,.93);
      c.lineWidth=2.2;c.strokeStyle=color[i];
      for(let j=0;j<6;j++){
        c.rotate(PI/3);
        c.beginPath(); c.moveTo(0,0);c.lineTo(r,0);
        c.moveTo(r*.47,0); c.lineTo(.72*r,-r*.24);
        c.moveTo(r*.47,0); c.lineTo(.72*r,r*.24);
        c.stroke();
      }
      star(c,0,0,r*.65,'#fffffc');
      c.restore();
    };
    function streaks(d,alpha) {
      if(alpha<=0)return;
      c.save();
      for(let j=1;j<94*q;j++){
        const a=j*2.4, k=frac(.77*j+u*1.55);
        const radius=488+410*k;
        c.translate(800,356); c.scale(1,.56);
        c.rotate(a+d*.08);
        c.fillStyle=(j%3===1?'#87dbff':'#ffffff');
        c.globalAlpha=alpha*sin(PI*k)*.72;
        c.beginPath();c.moveTo(radius,0);
        c.lineTo(radius+58+220*frac(j*.47),3+6*frac(.257*j));
        c.lineTo(radius+84+220*frac(j*.47),-2);c.fill();
        c.rotate(-a-d*.08);c.scale(1,1/.56);c.translate(-800,-356);
      }
      c.restore();
    }
    // The collision clock stays shared with the audio. Different trajectories
    // tell the exchanges apart even when the next paper arrives in one second.
    function exchange(play) {
      const approach=fade((u-.07)/.56), hit=sat((u-.63)/.5);
      const air=gate(u,.01,.20,.64,1.11);
      if(!air)return;
      const center=play==='leap'?458:play==='frost'?361:play==='orbit'?349:313;
      c.save();
      c.translate(800,center);
      const colors=['#61f0ff','#ff9884'];
      for(let i=0;i<2;i++){
        const sign=i?1:-1;
        const path=f=>{
          const reach=(1-f)*sign;
          if(play==='orbit'){
            const angle=f*4.6+.24;
            return [190*reach*cos(angle),136*reach*sin(angle)];
          }
          if(play==='leap')return [220*reach, -104*sin(PI*f)-10*sign*(1-f)];
          if(play==='frost')return [211*reach,66*sign*sin(PI*f)];
          return [238*reach,-96*sign*(1-f)+57*sin(TAU*f)];
        };
        for(let line=-1;line<=1;line++) {
          c.beginPath();
          for(let j=0;j<=32;j++){
            const f=sat(approach-.83*j/32);
            const [x,y]=path(f);
            c.lineTo(x,y+line*18*sin(f*PI));
          }
          c.globalAlpha=air*(1-hit)*.7;
          c.strokeStyle=colors[i];c.lineWidth=line?2:10;c.stroke();
          if(!line){c.lineWidth=3;c.strokeStyle='#fff';c.stroke()}
        }
        const [x,y]=path(approach);
        c.globalAlpha=air*(1-hit);
        glow(c,i?sun:mint,x,y,200,180);
        if(!i)flare(x,y,38+8*approach,-u*4,i);
        else star(c,x,y,41,'#ffffe3');
      }
      const bloom=ease(hit);
      if(play==='frost'||play==='orbit'){
        // An ice rosette grows across the two lanes. Keep the faces clear.
        const radius=play==='frost'?143:107;
        c.save();c.globalAlpha=.86*air;
        c.rotate((play==='orbit'?1:-1)*u*.69);
        const sides=play==='frost'?6:10;
        const size=radius*(.19+.38*approach+.6*bloom);
        for(let k=0;k<sides;k++){
          c.rotate(TAU/sides);
          c.beginPath();c.moveTo(0,0);c.lineTo(size*.49,-size*.13);
          c.lineTo(size,0);c.lineTo(size*.49,size*.13);c.closePath();
          c.fillStyle=k%2?'#fd6685b0':'#65dfffa0';
          c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
          star(c,size*1.15,0,7,'white');
        }
        c.restore();
      }
      if(hit>0){
        c.globalAlpha=air*(1-hit);
        glow(c,pearl,0,0,500,300);
        if(play==='leap'||play==='comet'){
          c.save();
          c.rotate(play==='leap'?0:-.39);
          for(let j=0;j<2;j++){
            c.strokeStyle=colors[j];c.lineWidth=6*(1-hit);
            c.beginPath();c.ellipse(0,0,25+bloom*341,11+bloom*(j?79:117),.12-j*.24,0,TAU);c.stroke();
          }
          c.restore();
        }
        for(let j=0;j<42*q;j++){
          const a=j*2.4, d=(.3+.7*frac(j*.762))*bloom;
          const x=d*232*cos(a), y=d*162*sin(a)+54*hit*hit;
          star(c,x,y,4+9*frac(j*.43),j%3?colors[+(x>0)]:'#fff');
        }
        star(c,0,0,88*(1-hit),'#fff');
      }
      c.restore();
    }
    const variation=kind==='clash' && rig.trick.play && rig.trick.play!=='shield' && u<1.21;
    if(variation)exchange(rig.trick.play);

    if(kind==='clash' && !variation){
      const impact=u-.63;
      const aim={x:800,y:alternate?391:328};
      streaks(impact,gate(u,.26,.61,.67,.93));
      if(impact>-.04 && impact<.66){
        const a=sat(impact/.66), pop=ease(a*5);
        const {x,y}=aim;
        c.save(); c.translate(x,y);c.globalAlpha=(1-a)**1.35;
        glow(c,pearl,0,0,585*pop,290*pop,1);
        if(!alternate) {
          for(let j=0;j<6;j++) {
            const theta=PI*j/3+1.92*a;
            flare(192*ease(a)*cos(theta),155*ease(a)*sin(theta),29*(1-a),theta,j%2);
          }
        }
        glow(c,pearl,0,0,1160*pop,34,.91);
        for(let i=0;i<2;i++) {
          const dir=i?1:-1;
          c.lineWidth=6*(1-a);
          c.strokeStyle=color[i];
          c.beginPath();c.ellipse(0,0,38+a*237,38+a*245,dir*(.38+a),i*PI,(i+1)*PI);c.stroke();
        }
        for(let j=0;j<42*q;j++){
          const a0=j*2.399, f=frac(j*.416);
          const dist=(70+228*f)*ease(a*1.62);
          const cx=cos(a0)*dist, cy=sin(a0)*dist*.78+89*a*a;
          c.save();c.translate(cx,cy);c.rotate(a0);
          c.beginPath();c.moveTo(-40*(1-a)*f,0);c.lineTo(0,4*f);
          c.lineTo(25*f,0);c.lineTo(0,-5*f);c.fillStyle=j%3===0?'#fff':color[+(cx>0)];c.fill();
          c.restore();
        }
        c.rotate(impact*1.72);
        // Opposing halves of the crest fan out after contact.
        for(let j=0;j<12;j++){
          c.rotate(PI/6);const r=(j%2?104:164)*pop*(1-a);
          c.fillStyle=j%2?'#93faff':'#ffa66e';
          c.beginPath();c.moveTo(0,-.19*r);c.lineTo(r,0);c.lineTo(0,.21*r);c.fill();
        }
        star(c,0,0,(138*pop+19)*(1-a),'white');
        c.restore();
      }
    }
    // The keeper unfolds six beveled ice leaves while
    // the sprinter banks a shooting star. No trajectory crosses the score bar.
    function signature() {
      const {charge,castOut,burst}=rig.trick;
      const quick = u < 1.21;
      const lift=quick ? rig.trick.opening : gate(u,1.22,1.95,3.37,3.61);
      const impact=u-3.39;
      const x0=800, y0=quick ? (alternate?391:328) : (alternate?365:318);
      const reach=quick ? fade((u-.335)/.295) : fade((u-2.71)/.68);
      const cyan='#52fffc',hot='#ff385f';
      const at=(p,i)=>({
        x:i?min(p.x-53*p.size,p.palm?.x||p.x):max(p.x+53*p.size,p.palm?.x||p.x),
        y:(p.chest?.y??(p.y-56*p.size))-17*p.size
      });
      const gem=(x,y,r,theta)=>{
        c.save();c.translate(x,y);c.rotate(theta);
        glow(c,mint,0,0,6*r,6*r,.83);
        // Two linked polygons spin in opposite directions around a snow crystal.
        for(let a=0;a<2;a++) {
          c.save();c.rotate(a ? u*1.5 : -u*1.4);
          c.beginPath();
          for(let k=0;k<6;k++){
            const t=TAU*k/6, d=r*(1.03+.14*a);
            c.lineTo(d*cos(t),d*sin(t));
          }
          c.closePath();c.lineWidth=a?1.7:3.1;c.strokeStyle=a?'#c1fcff':'#43eaff';c.stroke();
          c.restore();
        }
        c.fillStyle='#02238e99';c.beginPath();c.arc(0,0,.78*r,0,TAU);c.fill();
        for(let k=0;k<6;k++){
          c.rotate(PI/3);
          c.lineWidth=2.4; c.strokeStyle='#ceffff';
          c.beginPath();
          c.moveTo(0,0);c.lineTo(.53*r,-.18*r);c.lineTo(r,0);
          c.lineTo(.53*r,.18*r);c.closePath();c.fillStyle='#20e7ff';c.fill();c.stroke();
          c.beginPath();c.moveTo(0,0);c.lineTo(.53*r,.18*r);c.lineTo(.98*r,0);
          c.closePath();c.fillStyle='#1270dc';c.fill();
          c.beginPath();c.moveTo(.48*r,0);c.lineTo(.71*r,-.26*r);
          c.moveTo(.48*r,0);c.lineTo(.71*r,.26*r);
          c.strokeStyle='#f3ffff';c.lineWidth=4;c.stroke();
          star(c,1.16*r,0,.063*r,cyan);
        }
        star(c,0,0,r*.39,'#ffffff');
        c.restore();
      };
      function comet(x,y,r,angle) {
        c.save();c.translate(x,y);
        glow(c,sun,0,0,6.9*r,6.9*r,.91);
        // A curved fireball, with its tails swept to the outside of its arc.
        c.rotate(angle);
        for(let k=0;k<3;k++){
          c.rotate(TAU/3);c.beginPath();
          c.moveTo(-r*.54,.1*r);
          c.bezierCurveTo(-r*1.9,-r*.38,-r*.3,-r*1.68,r*1.26,-r*.88);
          c.bezierCurveTo(r*.64,-r*.99,-r*.49,-r*.75,-r*.54,.1*r);
          const flare=c.createLinearGradient(-r,0,r,-r);
          flare.addColorStop(0,'#8d155ed4');flare.addColorStop(.56,hot);flare.addColorStop(1,'#ffd290c9');
          c.fillStyle=flare;c.fill();
          c.strokeStyle='#ffb269';c.lineWidth=2.5;c.stroke();
        }
        c.rotate(-angle*.61);
        c.beginPath();
        for(let k=0;k<10;k++){
          const a=k*PI/5-PI*.5, d=k%2 ? .41*r : .93*r;
          c.lineTo(d*cos(a),d*sin(a));
        }
        c.closePath();c.fillStyle='#ffab49';c.fill();c.lineWidth=4;c.strokeStyle='#fff2c0';c.stroke();
        for(let k=0;k<5;k++){
          c.rotate(2*PI/5);c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*.91);
          c.lineTo(.24*r,-.33*r);c.closePath();c.fillStyle='#fff3ad';c.fill();
        }
        glow(c,pearl,0,0,r*3,r*3,.83);
        star(c,0,0,.44*r,'white');c.restore();
      }
      for(let i=0;i<2;i++){
          // A short parallel label ties each move to its own lane, above the ice.
          const label=quick ? gate(u,.012,.13,.83,1.03) : gate(u,1.37,1.71,2.89,3.17);
          if (label) {
            c.save();c.globalAlpha=label;c.translate(i?1385+156*(1-label):215-156*(1-label),175);
            c.transform(1,0,-.15,1,0,0);
            const back=c.createLinearGradient(-136,0,136,0);
            const accent=i?'#ff927c':'#77faff';
            back.addColorStop(0,'#05123522');back.addColorStop(.23,'#061033f0');
            back.addColorStop(.8,'#061033ee');back.addColorStop(1,'#05123511');
            c.fillStyle=back;c.fillRect(-136,-32,272,64);
            c.fillStyle=accent;c.fillRect(-102,29,205*label,3);
            c.font='900 39px Station,sans-serif';c.textBaseline='middle';c.textAlign='center';
            c.fillStyle='#fff';c.fillText(i?'유성 질주':'눈꽃 방패',0,0,205);
            star(c,i?106:-106,0,10,accent);
            c.restore();
          }
      }
      if(lift>0){
        c.save();c.globalAlpha=lift;
        const slow=fade((u-1.33)/1.29);
        const r=(quick ? 76+4*sin(u*12) : 44+36*slow+3*sin(9*u))*(1-.48*reach);
        const positions=skaters.map((p,i)=>{
          const d=i?-1:1, pin=at(p,i);
          const orbit=alternate ? 1 : -1;
          if (quick) {
            // The shield sets, then presses forward. The comet sweeps in from above.
            const spring=fade(u/.265);
            const ready=x0-d*(i ? 160-36*spring : 140-31*spring);
            const x=ready+(x0-ready)*reach;
            const y=y0+(i ? -85*sin(PI*spring*.67)*orbit : 24*orbit)*(1-reach);
            return {x,y,d,pin};
          }
          const start=x0-d*(126+12*cos(u*5.44));
          const x=start+(x0-start)*reach;
          const y=y0+(1-reach)*(i ? -66*sin((u-1.68)*3.9) : 52*cos((u-1.43)*3.91))*orbit;
          return {x,y,d,pin};
        });
        positions.forEach(({x,y,d,pin},i)=>{
          const stroke=i?hot:cyan;
          for(let k=-1;k<=1;k++){
            const offset=sin(u*6.6+k)*18;
            c.beginPath();c.moveTo(pin.x,pin.y);
            c.quadraticCurveTo((pin.x+x)/2,pin.y+(i?-28:28)+offset+41*k,x,y);
            c.strokeStyle=stroke;c.lineWidth=k===0 ? 10+8*castOut : 2.8;c.stroke();
            c.lineWidth=k===0?4:1.2;c.strokeStyle='#fffbef';c.stroke();
          }
          for(let k=0;k<16*q;k++){
            const t=frac(k*.43+u*.86);
            const w=(1.85-t*.85)*r,a=k*2.399+d*u*2.2;
            const px=x+w*cos(a),py=y+w*sin(a);
            c.fillStyle=stroke;
            if(k%4===0)star(c,px,py,3+7*t,'#fff');
            else { c.beginPath(); c.arc(px,py,1+2*t,0,TAU);c.fill(); }
          }
          const size=r*lift;
          if (i) comet(x,y,size*.86,-u*(quick?5.65:3.58));
          else gem(x,y,size,.54*u+slow*1.02+reach*1.17);
        });
        c.restore();
      }
      streaks(impact,gate(u,2.68,3.31,3.64,4.12));
      if(impact<-.065||impact>1.42)return;
      if(impact>0){
        const k=sat(impact/1.01);
        c.save();c.globalAlpha=sin(k*PI)**.65;c.translate(x0,y0);
        for(let j=0;j<12;j++){
          const a=j*TAU/12+(alternate ? .38 : .16)+.29*k;
          const x=cos(a)*ease(k)*390, y=sin(a)*ease(k)*228+88*k*k;
          const w=(1-k)*28;
          if(Math.abs(x)>218 && Math.abs(y)<127)continue;
          if(x<0)flare(x,y,w,a+k*4,0);
          else{glow(c,sun,x,y,w*6,w*6);star(c,x,y,w,'#fff2bd');}
        }
        c.restore();
      }
      const phase=sat(impact/1.42), hit=gate(impact,-.065,.043,.1,.58);
      const fall=(1-phase)**1.35;
      c.save();c.translate(x0,y0);
      // One sustained flare, then colour fragments fall back to the ice.
      glow(c,pearl,0,0,1600,93,hit*.92);
      glow(c,pearl,0,0,960,786,burst*.92);
      for(let k=0;k<2;k++){
        const p=sat((impact-k*.14)/.75);
        if(!p||p===1)continue;
        c.save();c.globalAlpha=(1-p)*.87;c.rotate(.23-k*.46);
        c.lineWidth=(1-p)*9;c.strokeStyle=k?cyan:'#ffae86';
        c.beginPath();c.ellipse(0,0,68+550*ease(p),78+202*ease(p),0,0,TAU);c.stroke();
        c.restore();
      }
      c.globalAlpha=fall;
      for(let i=0;i<Math.floor(85*q);i++){
        const a=i*2.399+.16*phase,depth=frac(i*.741);
        const flight=1-(1-phase)**4;
        const x=(90+452*depth)*flight*cos(a), y=(98+137*depth)*flight*sin(a)+221*phase*phase;
        const col=i%3===0?'#fff':x>0?'#ff8555':'#72fdff';
        const w=4+11*depth;
        c.save();c.translate(x,y);c.rotate(a+phase*3);
        if(i%6===0)star(c,0,0,w*1.35,col);
        else {c.beginPath();c.moveTo(-w*3.6*fall,0);c.lineTo(0,w*.32);
          c.lineTo(w,0);c.lineTo(0,-w*.32);c.fillStyle=col;c.fill();}
        c.restore();
      }
      if(hit>0){
        c.globalAlpha=hit;
        c.rotate(.25+phase);
        for(let k=0;k<10;k++){
          c.rotate(PI/5);const len=(k%2?125:193)*hit;
          c.beginPath();c.moveTo(0,-27);c.lineTo(len,0);c.lineTo(0,27);
          c.fillStyle=k%2?cyan:'#ff9771';c.fill();
        }
        star(c,0,0,134*hit,'#fff');
      }
      c.restore();
    }
    if(kind==='clash' && !variation) signature();
    if(kind==='pass'||kind==='dash')streaks(1,gate(u,.2,.51,.75,1.24));
    skaters.forEach((p,i)=>{
      const m=moves[i];
      const groundX=p.iceX??p.x, groundY=p.iceY??p.y;
      const chest=p.chest||{x:p.x,y:p.y-p.size*55};
      const dir=i?1:-1;
      if(m.air || m.dash){
        const amp=m.air||m.dash;
        const w=amp*(m.spin?1.05:.84);
        c.save();
        c.globalAlpha=.93*amp;
        c.translate(chest.x,chest.y+32*p.size);
        c.rotate(dir*(m.dash ? .12 : .091+.115*sin(m.p*PI)));
        // Tapered crescents wrap around the body, leaving the eyes clear.
        for(let layer=0;layer<2;layer++){
          const rx=(1.05+.17*layer)*p.size*89, h=rx*(m.dash ? .20 : .238);
          const head=dir*(.26+u*8+PI*layer);
          c.beginPath();
          for(let j=0;j<=32;j++){
            const f=j/32,a=head+f*dir*3.73;
            c.lineTo(rx*cos(a),h*sin(a)+29);
          }
          for(let j=32;j>=0;j--){
            const f=j/32,a=head+f*dir*3.73,k=1-.152*sin(PI*f);
            c.lineTo(k*rx*cos(a),k*h*sin(a)+29);
          }
          c.fillStyle=layer?color[i]:'#fbffff';c.fill();
          const x=rx*cos(head+1.92*dir), y=h*sin(head+1.92*dir)+29;
          star(c,x,y,13*w,'#fff');
        }
        c.restore();
      }
      const age=m.land;
      if(age!=null && age>=0 && age<.46){
        const f=age/.46;
        c.save();c.translate(groundX,groundY);
        c.globalAlpha=(1-f)**1.54;
        c.strokeStyle='#e1fcff';c.lineWidth=6*(1-f);
        c.beginPath();c.ellipse(0,0,40+193*ease(f),13+43*ease(f),0,0,TAU);c.stroke();
        glow(c,pearl,0,-3,511,111,.95);
        for(let k=1;k<34*q;k++){
          const x=(k%2?1:-1)*(22+ease(f)*(43+164*frac(k*.459)));
          const y=-f*(1-f)*4*(17+97*frac(k*.118));
          if(k%5) {c.fillStyle=k%3?'#f9ffff':color[i];c.fillRect(x,y,5,5);}
          else star(c,x,y,6+5*frac(k*.316),'#fff');
        }
        c.restore();
      }
    });
    c.restore();
  }
  return {audit,glide,credit,finish,duelEffects,spritz,opening,faceOff,focus,ceremony,celebrate,straight};
};
