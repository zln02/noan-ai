/* Run in an isolated Chrome. No connections to the vote service or playback. */
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../studio/vote');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    await page.route('**/*',r=>r.abort());
    await page.setContent('<canvas id="rink"></canvas>');
    for(const file of ['../../shared/vendor/three/three.min.js','track/bowl.js','winter-arena.js','arena.js','ice-duel.js'])
      await page.addScriptTag({path:path.resolve(dir,file)});
    const frames=await page.evaluate(()=>{
      const rink=document.querySelector('canvas');
      const racing=createRacers(THREE,rink,[1,2]);
      if(!racing.arena)throw Error('Missing arena');
      let count=0;
      try {
        for(const width of [720,1440]) {
          racing.resize(width);
          for(const leader of [0,1]) {
            for(const [shot,t] of [['film',0],['film',5.6],['approach',1],['rail',2],['trail',.24],['trail',3],['crane',2.45],['blades',.11],['blades',2.8],['wide',.54],
              ['tie',.44],['chase',.07],['chase',.69],['chase',1.6],['overhead',.9],['front',1.15],
              ...[0,.6,1.45,1.8,2.3,4].map(t=>['line',t])]) {
              const rig={shot,inBowl:true,dt:.016,time:t,age:t,arc:t*.45,passing:shot==='chase',
                leader,remaining:shot==='overhead'?1:32,fraction:.73,difference:leader?-2:2,
                faceOff:shot==='tie',drive:.7,bank:0,power:1,positions:[0,1].map(i=>
                  ({x:800,y:455,size:2,phase:t*7.2+i*2.35,pace:.8,winner:false,energy:.29,depth:0}))};
              if(shot==='film')rig.crane=t;
              if(shot==='line')Object.assign(rig,{crossing:t,lunge:t>.9&&t<2.4?1:0,detail:.5,
                leader:-1,remaining:0,difference:0,fraction:1,lineAngle:1.5,arc:1.5+.067*(t-1.5)});
              racing.frame(rig.positions,t,rig);
              for(const p of rig.positions) {
                if(shot==='line' && !(p.iceY>60 && p.iceY<558 && p.iceX>125 && p.iceX<1475))
                  throw Error('Clipped skate at '+t+'s: '+p.iceX+', '+p.iceY);
                if(!(p.x>0 && p.x<1600 && p.y>0 && p.y<750 && p.size>0))
                  throw Error('Skater outside frame in '+shot+' '+p.x+','+p.y);
              }
              if(rig.passing) {
                const along=rig.positions.map(({skate:{pos}})=>pos.z*Math.cos(rig.arc)-pos.x*Math.sin(rig.arc));
                if((t<.1 && along[leader]>=along[1-leader]) || (t>1.5 && along[leader]<=along[1-leader]))
                  throw Error('Incorrect pass for '+leader);
              }
              count++;
            }
          }
          const duel=createIceDuel(rink);
          for (const [cue,leader,at] of [['tie',-1,.95],['tie',-1,1.74],
              ['tie',-1,2.24],['tie',-1,2.61],['tie',-1,3.25],['tie',-1,3.53],
              ['tie',-1,3.96],['tie',-1,4.69],['quarter',0,.66],['half',1,.74],
                                         ['turn',1,1.39],['turn',0,1.34],['five',1,.5]]) {
            duel.reset();
            duel.start(cue,0,leader);
            const trick=duel.take(at,true,leader,5);
            if(!trick)throw Error('No action for '+cue);
            const rig={shot:cue==='tie'?'front':'chase',inBowl:true,trick,
              festival:{aurora:1,spires:1,sprint:cue==='five'?1:0,duel:cue==='tie'?1:0},dt:.016,time:at,age:at,arc:1.42,passing:cue==='turn',
              leader,remaining:5,fraction:.73,difference:leader<0?0:leader?-1:1,
              faceOff:cue==='tie',drive:.72,bank:0,power:1,positions:[0,1].map(i=>
                ({x:800,y:455,size:2,phase:at*7.2+i*2.35,pace:.8,winner:false,energy:.32,depth:0}))};
            racing.frame(rig.positions,at,rig);
            rig.positions.forEach((p,i)=>{
              if(!(p.palm.x>0 && p.palm.x<1600 && p.palm.y>0 && p.palm.y<675 && p.iceY>0 && p.iceY<675))
                throw Error('Clipped '+cue+' '+JSON.stringify(p));
              const jumps=cue==='tie' ? (at===.95 || at===3.96 || ((at===2.24||at===2.61)&&i===1))
                : cue!=='five' && (cue!=='turn' || leader===i);
              if((p.skate.pos.y>0)!==jumps || (jumps && p.y>=p.iceY))throw Error('Incorrect jump '+cue);
            });
            count++;
          }
          const gl=rink.getContext('webgl2');
          if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw error');
        }
      } finally {racing.dispose();}
      return count;
    });
    assert.deepEqual(errors,[]);
    console.log('PASS',frames,'arena frames, both passing directions, two resolutions');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
