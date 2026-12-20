// Offline art export. Run with Node, Playwright, Chrome and ffmpeg from the repo.
// No channel data is used. Only the two standard bib numbers are baked in.
const {chromium} = require('playwright');
const {join} = require('node:path');
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const root = join(__dirname, '..');
const vote = join(root, 'studio/vote');
const track = join(vote, 'track');

async function poses(page, team) {
  console.log('Drawing 144 poses for team',team+1);
  const uri = await page.evaluate(i => {
    const canvas = document.querySelector('#rink');
    const atlas = document.createElement('canvas');
    const ctx = atlas.getContext('2d');
    const renderer = window.createRacers(THREE, canvas, [1,2]);
    renderer.resize(1600);
    // Six views × 24 cyclic poses. Match the layout in track-camera.js.
    const width = 168, n = 24, cols = 12;
    atlas.width = atlas.height = cols * width;
    ctx.imageSmoothingQuality = 'high';
    const angles = [
      {face:.04, yaw:0, pitch:.045, shot:'front'},
      {face:.97, yaw:.025, pitch:.15, shot:'wide'},
      {face:.84, yaw:.04, pitch:.18, shot:'chase', bank:.23},
      {face:1.17, yaw:.04, pitch:.78, shot:'overhead'},
      {face:0, yaw:-.02, pitch:.13, shot:'podium'},
      {face:0, yaw:0, pitch:.06, shot:'front'}
    ];
    for (let a = 0; a < angles.length; a++) {
      for (let f = 0; f < n; f++) {
        const u = f/n * 2*Math.PI, winner = a === 4;
        const rig = {age:1.8, bank:0, dt:1/24, roll:0, power:.96, ...angles[a]};
        const positions = [0,1].map(j => ({
          x:800, y:450 + (winner ? 155 : a === 3 ? 176 : 244),
          size:j !== i ? 0 : winner ? 2.08 : 2.53, phase:u,
          energy:0, winner:winner && i === j, pace:winner || a === 5 ? 0 : .83
        }));
        renderer.frame(positions, u/3, rig);
        const k = a*n+f;
        ctx.drawImage(canvas, 512,162,576,576, (k%cols)*width,Math.floor(k/cols)*width,width,width);
      }
    }
    renderer.dispose();
    return atlas.toDataURL('image/webp', .91);
  }, team);
  if (!uri.startsWith('data:image/webp;')) throw Error('WebP encoder unavailable');
  fs.writeFileSync(join(track, 'racer-' + (team+1) + '.webp'), Buffer.from(uri.split(',')[1], 'base64'));
}

async function opening(page) {
  await page.evaluate(() => {
    const skaters=document.querySelector('#rink');
    const racers=window.createRacers(THREE,skaters,[1,2]);
    if(!racers.arena)throw new Error('Winter arena unavailable');
    racers.resize(1920);
    const film=document.createElement('canvas');
    film.width=1920;film.height=778;
    const ctx=film.getContext('2d');
    const smooth=v=>{const n=Math.min(1,Math.max(0,v));return n*n*(3-2*n);};
    window.renderOpening=t=>{
      const positions=[0,1].map(i=>({
        phase:t*7.1+i*2.35, winner:false, energy:.24,
        pace:.83, x:800,y:450,size:2,depth:0
      }));
      const rig={crane:t,age:t,dt:1/60,shot:'opening',time:t,positions,
        drive:.45,bank:0,roll:0,power:1,leader:-1,faceOff:false};
      racers.frame(positions,t,rig);
      ctx.drawImage(skaters,0,0);
      const line=ctx.createLinearGradient(0,0,0,190);
      line.addColorStop(0,'#061736a8');line.addColorStop(1,'#04163700');
      ctx.fillStyle=line;ctx.fillRect(0,0,1920,190);
      return film.toDataURL('image/jpeg',.956).split(',')[1];
    };
  });

  const encoder = spawn('ffmpeg', [
    '-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0',
    '-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',
    join(vote,'opening.mp4')
  ], {stdio:['pipe','inherit','inherit']});
  const done = once(encoder,'close');
  try {
    for (let n=0; n<340; n++) {
      if(n%60===0) console.log("Opening frame", n);
      const bytes = await page.evaluate(t => renderOpening(t), n/60);
      if (!encoder.stdin.write(Buffer.from(bytes,'base64'))) await once(encoder.stdin,'drain');
    }
  } finally {
    encoder.stdin.end();
  }
  if ((await done)[0] !== 0) throw Error('Failed to encode opening');
  const thumb = await page.evaluate(() => {
    const frame = document.createElement('canvas');
    frame.width = 1152;
    frame.height = 466;
    const ctx = frame.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + renderOpening(4.98);
    return img.decode().then(() => {
      ctx.drawImage(img,0,0,1152,466);
      return frame.toDataURL('image/jpeg',.92).split(',')[1];
    });
  });
  fs.writeFileSync(join(track,'preview.jpg'), Buffer.from(thumb,'base64'));
}

(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome', args:['--mute-audio','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    page.on('pageerror', e=>{ throw e; });
    page.on('console', m=>{ if(m.type()==='error') throw new Error(m.text()); });
    await page.setContent('<canvas id="rink"></canvas>');
    await page.addScriptTag({path:join(root,'shared/vendor/three/three.min.js')});
    await page.addScriptTag({path:join(vote,'track/bowl.js')});
    await page.addScriptTag({path:join(vote,'winter-arena.js')});
    await page.addScriptTag({path:join(vote,'arena.js')});
    await page.addScriptTag({path:join(vote,'rink-light.js')});
    if (!process.argv.includes('--opening-only')) for (const team of [0,1]) await poses(page,team);
    await opening(page);
    console.log("Opening and preview ready");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
