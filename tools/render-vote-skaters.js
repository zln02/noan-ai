// Offline art export. Run with Node, Playwright, Chrome and ffmpeg from the repo.
// No channel data is used. Only the two standard helmet numbers are baked in.
const {chromium} = require('playwright');
const {join} = require('node:path');
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const root = join(__dirname, '..');
const vote = join(root, 'studio/vote');
const track = join(vote, 'track');

async function poses(page, team) {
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
          size:j !== i ? 0 : winner ? 2.08 : 2.68, phase:u,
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
  const photo = fs.readFileSync(join(track, 'corner.jpg')).toString('base64');
  await page.evaluate(async photo => {
    const rink = new Image();
    rink.src = 'data:image/jpeg;base64,' + photo;
    await rink.decode();
    const skaters = document.querySelector('#rink');
    const racers = window.createRacers(THREE, skaters, [1,2]);
    racers.resize(1920);
    const film = document.createElement('canvas');
    film.width = 1920;
    film.height = 724;
    const ctx = film.getContext('2d');
    ctx.scale(1.2,1.2);
    const smooth = t => {
      t = Math.min(1,Math.max(0,t));
      return t*t*(3-2*t);
    };
    const {sin,cos} = Math;
    // One tracking shot. Pull back as the pair approaches, then ease into
    // the live camera's resting positions. Both teams cover the same distance.
    const light = window.createRinkLight();
    window.renderOpening = t => {
      const finish = smooth((t-3.8)/1.75);
      const push = smooth(t/1.1) * (1-finish);
      const glide = smooth(t/4.8);
      const pan = sin(t*1.15) * (1-finish);
      const zoom = 1 + .1 * (1-glide);
      ctx.save();
      ctx.translate(800+38*pan*(1-glide),302);
      ctx.scale(zoom,zoom);
      ctx.drawImage(rink,-800,-333,1600,666);
      ctx.restore();
      light(ctx,t,'front',38*pan*(1-glide),zoom,1);
      const rig = {
        face:.02 + (1-finish)*(.34*cos(t*1.58)+.08),
        pitch:.04 + .14*(1-glide), yaw:.09*pan, roll:-.026*pan,
        bank: .21*pan*push, dt:1/60, power:1, shot:'front', age:t
      };
      const positions = [-1,1].map((side,i) => {
        const phase = t * 7.22 + side * 1.18;
        const size = 1.35 + .87*glide + .29*push;
        const x = 800 + side*(240+125*glide) + pan*57 + sin(phase)*push*13;
        const y = 378 + glide*153 + 18*pan*push;
        const trail = ctx.createLinearGradient(x,y,x,220);
        trail.addColorStop(0, i ? '#ff17479b' : '#005aff9b');
        trail.addColorStop(1,'#ffffff00');
        for (const foot of [-1,1]) {
          const offset = foot*17*size;
          ctx.lineWidth=5;
          ctx.strokeStyle=trail;
          ctx.beginPath();
          ctx.moveTo(x+offset,y);
          ctx.bezierCurveTo(x+offset-60*rig.face,y-38,x+offset-side*70-160*rig.face,296,755+offset,236);
          ctx.stroke();
        }
        ctx.save();
        ctx.fillStyle = '#e7faff';
        for (let j=0; j<76; j++) {
          const u = (t*1.8+j*.618)%1;
          const launch = .45+.55*Math.abs(sin(phase-u*3.8));
          const angle = j*4.32;
          ctx.globalAlpha = (1-u)*.8*push;
          ctx.fillRect(x+u*178*launch*cos(angle), y-u*55-4*u*(1-u)*52*launch, 2+j%5,1+j%2);
        }
        ctx.restore();
        return {x,y,size,phase,pace:(1-finish)*(.69+.28*push),energy:.12*push,winner:false};
      });
      racers.frame(positions,t,rig);
      ctx.drawImage(skaters,0,0,1600,900);
      return film.toDataURL('image/jpeg',.96).split(',')[1];
    };
  },photo);

  const encoder = spawn('ffmpeg', [
    '-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0',
    '-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',
    join(vote,'opening.mp4')
  ], {stdio:['pipe','inherit','inherit']});
  const done = once(encoder,'close');
  try {
    for (let n=0; n<340; n++) {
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
    frame.height = 434;
    const ctx = frame.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + renderOpening(2.85);
    return img.decode().then(() => {
      ctx.drawImage(img,0,0,1152,434);
      return frame.toDataURL('image/jpeg',.92).split(',')[1];
    });
  });
  fs.writeFileSync(join(track,'preview.jpg'), Buffer.from(thumb,'base64'));
}

(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas id="rink"></canvas>');
    await page.addScriptTag({path:join(root,'shared/vendor/three/three.min.js')});
    await page.addScriptTag({path:join(vote,'arena.js')});
    await page.addScriptTag({path:join(vote,'rink-light.js')});
    if (!process.argv.includes('--opening-only')) for (const team of [0,1]) await poses(page,team);
    await opening(page);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
