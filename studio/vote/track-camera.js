/* The renderer has no storage or network except for its opening film and artwork.
   Numbers, animation state and timing come from the visible scoreboard. */
// Choose only on a cut. A held shot keeps its own clock across new ballots.
// Recent angles and previously used cuts matter more than a fixed running order.
function createRaceDirector() {
  const lengths = {wide:4.5, rail:3.7, front:2.9, overhead:2.65, chase:3.3,
    approach:3.8, trail:3.25, crane:4.25, blades:2.95};
  const opening = ['wide','rail','crane','approach','trail','front','blades','overhead'];
  const racing = ['trail','wide','blades','crane','rail','overhead','approach','front'];
  const sprint = ['blades','trail','rail','crane','chase','wide','approach','front'];
  const flat = ['wide','rail','overhead','approach','front'];
  const lastSeen = new Map(), links = new Map();
  let current, until, special, cuts, wasClose;
  function reset() {
    current = special = '';
    until = cuts = 0;
    wasClose = false;
    lastSeen.clear();
    links.clear();
  }
  reset();
  function set(shot, now, hold, event) {
    if (shot !== current) {
      links.set(current + '/' + shot, cuts);
      lastSeen.set(shot, ++cuts);
      current = shot;
    }
    special = event;
    until = now + hold;
    return shot;
  }
  function select(now, count, expected, gap, live3D, event) {
    if (event) {
      if (event !== special) set(event, now, 0, event);
      return current;
    }
    const left = expected-count;
    if (left <= 2) return set('overhead',now,0,'finish');
    const near = gap <= 1;
    if (!special && now < until) return current;
    const ratio = count/expected;
    const choices = !live3D ? flat : ratio < .28 ? opening : ratio < .77 ? racing : sprint;
    let pick, best = -Infinity;
    for (const [rank,shot] of choices.entries()) {
      const ago = cuts-(lastSeen.get(shot) ?? -8);
      if (ago < 3 || (shot==='overhead' && left<8)) continue;
      const repeated = cuts-(links.get(current+'/'+shot) ?? -30) < 20;
      const high = ['wide','crane','overhead','trail'];
      const contrast = high.includes(shot) !== high.includes(current);
      const drama = near && ['blades','rail','front'].includes(shot);
      const points = Math.min(ago,10)*.83 - rank*.48 - (repeated?6:0)
        + (contrast?2:0) + (drama?1.4:0) + (near!==wasClose && shot==='crane'?1.3:0);
      if (points > best) { pick=shot; best=points; }
    }
    wasClose=near;
    // Give a big move room to land. Use shorter views on the final straight.
    const span = lengths[pick] + (ratio<.32?.48:ratio>.76?-.35:0);
    return set(pick,now,span,'');
  }
  return {select,reset};
}


window.createIceTrack = function ($stage) {
  'use strict';
  const $ = (q) => $stage.querySelector(q);
  const light = window.createRinkLight?.();
  const night = window.createWinterShow?.();
  const director = createRaceDirector();
  const action = window.createIceDuel?.($stage);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI, min, max } = Math;
  const tints = ['#005aff', '#ff183e'],
    clamp = (v) => min(1, max(0, v));
  const fx = $('#fx'),
    ctx = fx.getContext('2d'),
    canvas = $('#arena');
  const enabled = () => !reduce.matches && !disconnected && !dead && state !== 'pause';
  // Board lights follow the public paper count even when lane totals are withheld.
  const lamps = { expected: 0, total: 0, reduced: false };
  let score = [0, 0],
    expected = 0,
    total = 0,
    numbers = [],
    state = 'ready',
    entered = 0;
  let disconnected = false,
    dead = false,
    gl = null,
    failed = false,
    played = false;
  let raf = 0,
    last = null,
    width = 0,
    filmTimer,
    frameCost = 0,
    pressure = 0,
    stable = 0,
    quality = 1,
    resolution = 1,
    filmRunning = false;
  const g = $('#ground').getContext('2d'),
    side = $('#ice'),
    bank = $('#corner'),
    introFilm = $('#opener');
  const smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const ease = (x) => 1 - (1 - clamp(x)) ** 3;
  const frac = (x) => x - Math.floor(x);
  let previousShot = '',
    stride = 0,
    travel = 0,
    lastEvent = 0,
    lastCut = 0,
    finishAt = -Infinity, finishArc = 0, finishStep = 0;
  // Integral of the skating cadence. Sample both ends of a frame so even
  // a dropped frame includes the whole push, glide and acceleration.
  function distance(s, chase, pass) {
    const glide = pass ? 0.31 * smooth((s - 0.16) / 0.62) : 0;
    return (s - glide) * (chase ? 8.72 : 6.77) + (1.8 / 2.45) * (1 - Math.exp(-s * 2.45));
  }
  const passDistance = distance(1.12, true, true);
  function direct(t, age, dt, c, mode, paused = false) {
    const diff = score[0] - score[1],
      left = expected - c;
    const leader = diff > 0 ? 0 : diff < 0 ? 1 : -1;
    const trick = action?.take(t, !paused && c>0, leader, left);
    let shot = 'front';
    if (mode === 'win') shot = leader !== -1 && c && !left ? 'podium' : 'front';
    else if (c && mode!=='review' && mode!=='pause' && !paused && mode!=='announce') {
      const event = trick ? ({clash:'front',pass:'chase',vault:'rail',spiral:'approach',dash:'chase'})[trick.kind]
        : mode==='turn' && age<2.85 ? 'chase' : mode==='tie' && age<5.1 ? 'front' : '';
      shot = director.select(t,c,expected,Math.abs(diff),!!gl?.arena,event);
    }
    if (mode === 'announce') shot = 'reveal';
    if (paused && mode !== 'win')
      shot = mode === 'turn' ? 'chase' : !c || !left || mode === 'tie' ? 'front' : 'wide';
    // Give both teams a single bow on the applause cue; the final tally stays on screen.
    const endTime=t-finishAt;
    const finish=!paused && mode==='review' && endTime>=0 && endTime<4.75;
    if (finish) shot='line';
    $stage.toggleAttribute('data-finish',finish);
    const curtain = mode === 'win' && !paused && leader !== -1 && c && !left && age >= 8 && age < 13.2;
    if (curtain) shot = 'front';
    const awards = !!night && mode === 'win' && (shot === 'podium' || curtain);
    $stage.toggleAttribute('data-gala', awards);
    $stage.toggleAttribute('data-movie', !!night && mode === 'ready');
    $stage.toggleAttribute('data-curtain', curtain);
    const play = trick?.play || '';
    if ($stage.dataset.play !== play) $stage.dataset.play = play;
    const change = shot !== previousShot;
    if (change) {
      if (!gl?.arena && previousShot && !paused && mode === 'counting' && c && left > 0 && t - lastCut > 1.5) {
        cut(shot === 'overhead' ? 'scan' : 'glide', t, leader);
      }
      if (!gl?.arena && (curtain || (previousShot === 'front' && shot === 'podium' && age >= 13.2)))
        cut('glide',t,leader);
      $stage.dataset.shot = shot;
      previousShot = shot;
      lastEvent = t;
      bank.style.display = ['wide', 'overhead'].includes(shot) ? 'none' : 'block';
      side.style.display = bank.style.display === 'block' ? 'none' : 'block';
    }
    const s = paused ? 1.24 : trick?.kind==='clash' ? trick.u :
      mode === 'turn' && shot === 'chase' ? age : t - lastEvent;
    const zoom = smooth(s / 2.4),
      surge = Math.exp(-s * 2.45);
    const go = !paused && c > 0 && (c < expected || mode === 'turn') && mode !== 'pause' ? 1 : 0;
    const chase = shot === 'chase',
      pass = chase && mode === 'turn',
      progress = distance(s, chase, pass);
    if (!paused) {
      const slow = trick?.kind==='clash' ? 1-.68*trick.charge-.42*trick.burst : 1;
      const step = (change ? dt * 6.77 : progress - distance(s - dt, chase, pass))*slow;
      stride += go ? step : dt * 5.4;
      if (go) travel += step / 6.77;
    }
    const pace = go * (0.8 + surge * 0.13);
    const glide = sin(stride * 0.5) * go;
    const rig = {
      shot, trick,
      passing: pass && !paused,
      leader,
      curtain: curtain ? age - 8 : undefined,
      waiting: mode === 'ready' && !paused,
      duel: mode === 'tie' && shot === 'front' && diff === 0 && go,
      age,
      dt,
      pitch: 0.142,
      yaw: 0.04,
      roll: 0,
      face: 0.94,
      bank: 0,
      power: 0.87,
      drive: 0,
      bend: 0,
      stride: paused ? 1.1 : stride,
      time: s,
    };
    let positions = [];
    // These are balanced two-shots. Scores cannot affect waiting or verification.
    rig.awards = awards;
    rig.faceOff = !!night && !!rig.duel;
    if(trick?.kind==='clash')rig.faceOff=true;
    rig.detail = quality;
    rig.audit = $stage.hasAttribute('data-audit');
    rig.verify = !!night && mode === 'review' && (rig.audit || (!paused && !!c && !left));
    rig.numbers=numbers;
    rig.pulse=paused ? -1 : (t-ballotAt)/.92;
    rig.side=ballotSide;
    rig.ceremonyFocus = !!night && mode === 'announce';
    rig.noMotion = paused;
    const baseX = (racers[0].x + racers[1].x) / 2;
    const plan = (x, y, k) => ({ x, y, size: k });
    let pan = 0;
    if (finish) {
      // No score input here. Both skates share a neutral finish line, even
      // if the last ballot was invalid or changed who was in front.
      const u=endTime;
      const reach=smooth((u-.34)/.94)*(1-smooth((u-2.07)/.67));
      const x=800 + 465*(smooth(u/3.1)-.5);
      rig.crossing=u;
      rig.lunge=reach;
      rig.face=.97; rig.pitch=.64; rig.power=.75;
      rig.stride=finishStep+5.2*min(u,.6)+1.37*max(0,u-.6)+3.4*max(0,u-2.19);
      for (const sign of [-1,1]) positions.push(plan(x,364+sign*110,1.34+.16*reach));
    } else if (awards && curtain) {
      const h=rig.curtain;
      const inward=smooth((h-.08)/1.13)*(1-smooth((h-1.55)/.94));
      rig.face=0; rig.yaw=0; rig.pitch=.035; rig.power=0;
      rig.five=inward;
      for (const sign of [-1,1]) positions.push(plan(800+sign*(372-190*inward),533,2.32));
    } else if (rig.faceOff) {
      const push=ease(s/.64), settle=smooth((s-1.15)/1.3);
      rig.face=0; rig.yaw=0; rig.pitch=.025; rig.bank=-.21-.06*sin(s*2.4);
      rig.power=.94;
      for (const sign of [-1,1]) {
        const size=2.55+.5*push-.15*settle;
        positions.push(plan(800+sign*(399-60*push), 579,size));
      }
    } else if (night && mode==='ready') {
      const glideIn=paused?1:ease(age/1.85);
      rig.face=0; rig.pitch=.04;rig.yaw=0;rig.power=0;
      for(const sign of [-1,1]) positions.push(plan(800+sign*(575-54*glideIn),616,2.34+.28*glideIn));
    } else if (rig.audit) {
      // The skaters have left the track. No placement or score hint until approval.
      for (const sign of [-1,1]) positions.push(plan(800+sign*350,420,0));
    } else if(rig.verify || rig.ceremonyFocus) {
      const zoom=rig.verify?ease(s/2.1):smooth(age/releaseSeconds);
      rig.face=0;rig.pitch=.01;rig.yaw=0;rig.power=0;
      for (const sign of [-1,1]) positions.push(plan(800+sign*(449-50*zoom),538,1.97+zoom*.47));
    } else if (shot === 'front' || shot === 'reveal') {
      const hero = shot === 'reveal',
        ramp = hero ? smooth(s / 1.94) : zoom;
      rig.face = 0.02;
      rig.pitch = 0.03 + 0.034 * cos(t * 1.03);
      rig.yaw = hero ? 0.01 : 0.105 * sin(t * 1.08);
      rig.power = hero ? 0 : 1;
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1;
        let k = hero ? 1.94 + ramp * 0.42 : 1.96 + 0.26 * ramp;
        if (!c && !hero) k = 2.2 + .25 * ramp;
        if (rig.duel) {
          // Balanced split: push toward both faces before the straightaway.
          const driveIn = smooth(s / 1.15);
          rig.yaw = .045 * sin(s * 2.5);
          k = 2.04 + .36 * driveIn;
        }
        if (mode === 'ready') {
          const sway = rig.waiting ? sin(age*.77) : 0;
          positions.push(plan(800 + sign * (441+19*sway), 527, 2.07+.09*sway));
          continue;
        }
        positions.push(
          plan(800 + sign * (310 + 55 * ramp) + go * sin(stride + i * 2.35) * 11, 531, k)
        );
      }
    } else if (shot === 'approach') {
      rig.yaw = 0.33 - 0.37 * zoom;
      rig.pitch = 0.031 + 0.056 * zoom;
      rig.face = 0.3 + 0.23 * zoom;
      pan = sin(s * 1.45 - 0.6);
      rig.bank = 0.24 * pan - 0.1;
      rig.roll = -0.068 + 0.067 * zoom;
      rig.power = 1.03;

      for (let i = 0; i < 2; i++) {
        const diff2 = clamp((score[i] - score[1 - i]) * 0.18 + 0.5) - 0.5;
        const k = 1.9 + zoom * .48 + diff2 * .23;
        positions.push(
          plan(
            800 + (i ? 1 : -1) * (330 + 33 * zoom) + pan * 72 + glide * 9,
            518 + diff2 * 81 + cos(1.45 * s - 0.6) * 15,
            k
          )
        );
      }
    } else if (shot === 'rail') {
      // Track both skaters at ice level, panning from profile toward the faces.
      const move = smooth(s / 3.5);
      pan = 2 * move - 1;
      rig.yaw = -.17 + .33 * move;
      rig.pitch = .034 + .022 * move;
      rig.face = 1.02 - .55 * move;
      rig.roll = .039 * pan;
      rig.bank = .21 - .16 * move;
      rig.power = 1.06;
      for (let i = 0; i < 2; i++) {
        const lane = i ? 1 : -1;
        positions.push(plan(800 + lane * (350 - 28 * move) + 102 * pan,
          508 + 15 * lane * pan, 2.11 + .48 * move));
      }
    } else if (shot === 'chase') {
      // Follow the pass through the bend. Delay the close-up until the
      // skaters separate so the rear skater stays visible at the crossing.
      const u = pass ? smooth(progress / passDistance) : zoom,
        inside = 504 + 594 * u,
        outside = 910 - 442 * u,
        cross = pass ? 1 - smooth(max(0, Math.abs(inside - outside) - 70) / 302) : 0,
        sling = pass ? smooth((s - 0.58) / 0.96) : 0.83 + 0.09 * sin(s * 2);
      // Rise over the crossing, then drop to blade height as the glide ends.
      // The drive also controls the near ice, spray and length of the exposure.
      rig.drive = pass ? smooth((s - 0.49) / 0.36) * (1 - smooth((s - 1) / 0.92)) : 0;
      rig.bend = cross;
      pan = pass ? 2 * u - 1 : 0.6 * sin(s * 1.6);
      rig.yaw = 0.34 - 0.33 * zoom - 0.2 * u - 0.09 * rig.drive;
      rig.pitch = 0.115 + 0.087 * zoom + 0.37 * cross - 0.068 * rig.drive;
      rig.face = 1.03 - 0.37 * zoom;
      rig.bank = 0.26 + 0.12 * cross + 0.055 * glide;
      rig.roll = -0.064 + 0.094 * u - 0.035 * rig.drive;
      rig.power = 1.16;
      for (let i = 0; i < 2; i++) {
        const ahead = leader === i;
        let x = ahead ? 755 + 348 * sling : 464 + 43 * sling;
        if (pass) x = ahead ? inside : outside;
        if (leader === -1) x = i ? 1090 : 500;
        const y = ahead ? 506 + 10 * zoom + 18 * cross : 456 - 110 * cross;
        const k = ahead ? 2.02 + .32 * sling - .78 * cross : 1.74 + .17 * zoom - .51 * cross;
        positions.push(plan(x, y, k));
      }
    } else if (shot === 'overhead') {
      rig.pitch = .76 + .095 * sin(s * 1.55);
      rig.yaw = 0.07 - 0.13 * zoom;
      rig.face = 1.17;
      rig.bank = 0.035;
      rig.power = 1.04;
      for (let i = 0; i < 2; i++) {
        const x = max(
          266,
          min(
            1340,
            left <= 2
              ? 1200 - (1 - score[i] / max(1, score[0], score[1])) * 1140 + (2 - left) * 75
              : 792 + (racers[i].x - baseX) * 1.45 + 83 * sin(s)
          )
        );
        // Ease a new tally into place without jumping at the finish line.
        const racer = racers[i];
        racer.finish = change || paused ? x : racer.finish + (x - racer.finish) * (1 - Math.exp(-7 * dt));
        positions.push(plan(racer.finish, 298 + 205 * i, 1.29));
      }
    } else if (shot === 'podium') {
      rig.face = 0;
      rig.pitch = 0.145;
      rig.yaw = -0.26 + 0.31 * ease(s / 1.63) + 0.05 * sin(s * 1.6);
      positions = [plan(1900, 530, 0), plan(1900, 530, 0)];
      positions[leader] = awards
        ? plan(800, 520 + 95*(1-ease(s/.86)), 1.96 + .52*ease(s/1.04))
        : plan(1190 + 22 * surge, 525, 2.25 + 0.25 * ease(s / 1.12));
    } else {
      rig.face = 0.94;
      rig.pitch = 0.192;
      rig.yaw = 0.09 * cos(t * 0.86);
      // Leave a clear corridor below the counter at the beginning of the race.
      // A travelling side camera keeps the pack in frame during the early count.
      const shift = max(0, 657 - baseX) * .89;
      const dolly = smooth(s / 3.8);
      rig.face -= .18 * dolly;
      rig.yaw -= .085 * dolly;
      for (let i = 0; i < 2; i++) {
        const x = min(1350, racers[i].x + shift);
        positions.push(plan(x, 322 + 206 * i, 1.13 + .082 * dolly));
      }
    }
    // Counter-pan only the rink. The scoreboard stays fixed.
    const backdrop = shot === 'wide' || shot === 'overhead' ? side : bank;
    if (shot === 'wide' && go) {
      rig.pan = 2.25 - 4.5 * smooth(s / 7);
      rig.zoom = 1.055;
    } else if (chase && go) {
      const scale = 1.092 + 0.052 * zoom + 0.045 * rig.drive - 0.035 * rig.bend;
      rig.pan = -3.1 * pan;
      rig.zoom = scale;
    } else {
      rig.pan = rig.duel ? .4 * sin(s*2.1) : rig.waiting ? sin(age*.37)*1.78 : go && shot !== 'overhead' ? -1.6 * pan - .18 * glide : 0;
      rig.zoom = rig.duel ? 1.035+.065*smooth(s / 1.15) : rig.waiting ? 1.048 + .008 * cos(age*.63) : go && shot !== 'overhead' ? 1.04 + .03 * zoom : 1;
    }
    const lift = chase && go ? 1.6 * rig.bend - rig.drive : 0;
    backdrop.style.transform = rig.zoom === 1 ? '' : 'translate(' + rig.pan + '%, ' + lift + '%) scale(' + rig.zoom + ')';
    // Push out of the bend with the leading skate. Keep both sides of a tie
    // at equal distance and never change the position of the score strip.
    rig.focal = !paused && go && (chase || shot === 'rail' || shot === 'approach') ? 2400 : 0;
    rig.positions = positions;
    for (let i = 0; i < 2; i++) {
      const p = positions[i];
      p.depth = rig.focal ? (p.y - 450) * 1.68 + rig.drive * 108 : 0;
      p.winner = shot === 'podium' && i === leader;
      p.pace = finish ? .79 : pace;
      p.energy = go * racers[i].energy;
      p.phase = rig.stride + i * 2.35;
    }
    // Keep score timing independent from the camera. Advance the rink
    // angle continuously, including through changes in race speed.
    rig.court=!!(gl?.arena && rig.awards && !paused);
    // Pull back, let the second skater join the bow, then push in for the
    // final photo. The podium, number and score never change owners.
    if (rig.court) {
      rig.salute=smooth((age-7.36)/1.05)*(1-smooth((age-12.55)/1.15));
      if (rig.salute>0) {
        positions[1-leader].size=2.32;
        positions[leader].winner=rig.salute<.98;
      }
    }
    rig.inBowl=!!gl?.arena && !!go && !paused && !awards &&
      !rig.ceremonyFocus && mode!=='review' && mode!=='ready';
    // The flat fallback uses the same flight envelope in screen space.
    if(trick && !rig.inBowl)positions.forEach((p,i)=>{
      p.iceY=p.y;
      p.y-=trick.moves[i].height*p.size*100;
    });
    rig.arc=travel*.45+1.32;
    if(finish) {
      // Integrate a speed ramp, not a frame counter. Both leading blades
      // cross at 1.5 s. Return to cruising speed as the camera lifts.
      const u=endTime;
      const delta=.067*(u-1.5)-.165*max(0,1-u/.86)**2+.084*max(0,u-2.12)**2;
      rig.lineAngle=finishArc+.02;
      rig.arc=finishArc+delta;
      rig.inBowl=!!gl?.arena;
    }
    // Share the same visual phase with the light desk and projected rink.
    rig.festival = c && left>0 && !paused && go ? {
      aurora: smooth((c/expected-.22)/.07),
      spires: smooth((c/expected-.47)/.07),
      sprint: smooth((c/expected-.79)/.09),
      duel: trick?.kind==='clash' ? smooth(trick.u/.49)*(1-smooth((trick.u-4.24)/.81)) : 0
    } : null;
    rig.remaining=finish ? 0 : left;
    rig.difference=diff;
    rig.fraction=finish ? 1 : expected?c/expected:0;
    return rig;
  }
  function pathLine(c, col, thick, coords) {
    c.beginPath();
    c.strokeStyle = col;
    c.lineWidth = thick;
    c.moveTo(...coords[0]);
    for (const st of coords.slice(1)) {
      if (st.length === 6) c.bezierCurveTo(...st);
      else c.lineTo(...st);
    }
    c.stroke();
  }
  // Project the heel through the shoe, base and active camera
  // rotations in arena.js. A lifted skate leaves a weaker trace on the ice.
  function blade(rig, r, i, foot) {
    const wave = sin(r.phase), strength = rig.power * r.pace;
    if (!gl) return { x: r.x + (foot * (20 + 13 * r.pace * wave) - 16) * r.size, y: r.y, weight: 1 };
    const lean = rig.bank + (i ? -0.018 : 0.018),
      push = foot * wave * strength,
      lift = max(0, -foot * cos(r.phase)) ** 2 * strength,
      toe = 0.18 * foot + 0.24 * push + 0.23 * lean,
      heading = rig.face + wave * 0.082 * strength - rig.yaw,
      lateral = foot * (15 + max(-push, 0) * 24) + lean * (16 * wave - lift * 42) - 21 * sin(toe),
      along = 23 * push + lift * 9 - 21 * cos(toe) * cos(0.45 * lift),
      dx = lateral * cos(heading) + along * sin(heading),
      z = along * cos(heading) - lateral * sin(heading),
      dy = z * sin(rig.pitch),
      dz = z * cos(rig.pitch) * r.size,
      near = rig.focal ? 1 / (rig.focal - r.depth - dz) : 0,
      scale = near ? rig.focal * near : 1;
    return {
      x: r.x + (dx * cos(rig.roll) - dy * sin(rig.roll)) * r.size * scale + (r.x - 800) * dz * near,
      y: r.y + (dy * cos(rig.roll) + dx * sin(rig.roll)) * r.size * scale + (r.y - 450) * dz * near,
      weight: 1 - 0.86 * clamp(lift * 1.9),
    };
  }
  function carve(rig, i, foot) {
    const r = rig.positions[i], { x, y, weight } = blade(rig, r, i, foot);
    const near = r.y > 460, color = tints[i],
      burst = near ? rig.drive : 0,
      length = (near ? 505 : 348) + burst * 197 + r.energy * 72,
      rise = (near ? 177 : 106) + foot * 18 + rig.bend * 32,
      slope = 0.09 + rig.bend * 0.15 + foot * 0.037,
      thickness = (near ? 7 : 5) * (0.65 + 0.35 * weight + 0.46 * burst);
    g.save();
    g.translate(x, y);
    // Curl back towards the vanishing point. Reuse the curve for the
    // reflected glow, team colour and sharp inner cut.
    const light = g.createLinearGradient(0, 0, 0, -rise);
    light.addColorStop(0, color);
    light.addColorStop(0.4, color + 'ce');
    light.addColorStop(1, color + '00');
    const core = g.createLinearGradient(0, 0, 0, -rise);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.52, '#ecffffd4');
    core.addColorStop(1, '#dcfcff00');
    g.beginPath();
    g.moveTo(2, 0);
    g.bezierCurveTo(-length * 0.44, -length * slope * 0.44, -length * 1.32, -rise * 0.55, -length * 0.72, -rise);
    g.strokeStyle = light;
    g.globalAlpha = 0.13 * weight;
    g.lineWidth = thickness * 3.8;
    g.stroke();
    g.globalAlpha = 0.32 + 0.63 * weight;
    g.lineWidth = thickness;
    g.stroke();
    g.strokeStyle = core;
    g.lineWidth = thickness * 0.32;
    g.stroke();

    // Ballistic chips in three depth bands. Distance drives their age so
    // the slow-motion glide also stretches the lifetime of each chip.
    const kick = weight * (0.55 + 0.45 * Math.abs(sin(r.phase)));
    const reach = (105 + 72 * kick + 82 * burst) * r.size;
    const height = (18 + 12 * kick + 18 * burst) * r.size;
    const mist = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    mist.addColorStop(0, '#ffffff');
    mist.addColorStop(1, '#c8f6ff00');
    g.save();
    g.rotate(slope + 0.1);
    g.translate(-reach * 0.29, -height * 0.18);
    g.scale(reach * 0.45, height * 0.64);
    g.fillStyle = mist;
    g.globalAlpha = kick * 0.57;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = layer === 0 ? '#bfeaff' : '#fff';
      g.globalAlpha = (0.32 + layer * 0.3) * kick;
      g.beginPath();
      for (let j = layer; j < (65 + 38 * burst) * quality; j += 3) {
        const seed = j + 71 * foot + 13 * i,
          u = frac(travel * (2 + frac(seed * 0.716)) + seed * 0.61803),
          back = u * reach * (0.28 + 0.72 * frac(seed * 0.437)),
          h = back * slope + 4 * u * (1 - u) * height * frac(seed * 0.291),
          z = (0.6 + layer * 0.61) * r.size * (1 - u * u);
        g.moveTo(-back, -h + z);
        g.lineTo(-back - z * (2 + 4 * u), -h - z);
        g.lineTo(-back + z, -h - z * 0.4);
      }
      g.fill();
    }
    g.restore();
  }
  // Inset ice markings sweep from the far boards to the lens. Project the
  // curves and their short inlaid dashes from a common point on the horizon.
  function edgeLines(rig, horizon) {
    const corner = rig.shot !== 'approach';
    const centre = 800 + rig.pan * 21;
    const bend = corner ? 405 + rig.drive * 165 : 0;
    const x = (side, u) => centre + side * (72 + 1040 * u) + bend * u * (1 - 2 * u);
    g.save();
    g.globalCompositeOperation = 'screen';
    const glint = g.createLinearGradient(0, horizon, 0, 600);
    glint.addColorStop(0, '#c2faff00');
    glint.addColorStop(.37, '#cdffff6e');
    glint.addColorStop(1, '#ffffffed');
    g.fillStyle = glint;
    for (const side of [-1, 1]) {
      g.beginPath();
      const first = x(side, 0);
      const mid = first + (side * 1040 + bend) / 2;
      g.moveTo(first, horizon);
      g.quadraticCurveTo(mid, horizon + 182, x(side, 1), horizon + 364);
      g.lineTo(x(side, 1) + 10, horizon + 364);
      g.quadraticCurveTo(mid + 4, horizon + 182, first, horizon);
      g.fill();
      for (let j = 0; j < 10; j++) {
        const phase = frac(travel * .64 + j / 10);
        const u = phase / (4 - 3 * phase);
        const v = min(1, u + .009 + u * .064);
        const a = x(side, u) - side * u * 64, b = x(side, v) - side * v * 64;
        const top = horizon + 364 * u, bottom = horizon + 364 * v;
        g.beginPath();
        g.moveTo(a, top);
        g.lineTo(b, bottom);
        g.lineTo(b + v * 29, bottom);
        g.lineTo(a + u * 29, top);
        g.fill();
      }
    }
    g.restore();
  }
  // Symmetric lanes on a dead heat. The divider is drawn behind both racers.
  function photoFinish(s) {
    g.save();
    g.translate(800, 336);
    g.transform(1, 0, -.18, 1, 0, 0);
    const tint = g.createLinearGradient(-600, 0, 600, 0);
    tint.addColorStop(0, '#074aeb14');
    tint.addColorStop(.499, '#004cfe78');
    tint.addColorStop(.501, '#e3134278');
    tint.addColorStop(1, '#ff245714');
    g.fillStyle = tint;
    g.fillRect(-990, -336, 1980, 603);
    const seam = g.createLinearGradient(0, -186, 0, 220);
    seam.addColorStop(0, '#ffffff00');
    seam.addColorStop(.4, '#ffffff');
    seam.addColorStop(.7, '#ffffff');
    seam.addColorStop(1, '#ffffff00');
    g.fillStyle = seam;
    g.fillRect(-2, -186, 4, 408);
    for (const dir of [-1, 1]) {
      g.fillStyle = dir === 1 ? '#ffd7da' : '#aaedff';
      for (let i = 0; i < 4; i++) {
        const u = frac(s * .72 + i / 4);
        g.globalAlpha = .86 * sin(u * PI);
        g.fillRect(8 * dir, dir * (57 + 135 * u), 3, 19 * dir);
      }
    }
    g.globalAlpha = 1;
    g.transform(1, 0, .18, 1, 0, 0);
    const k = .78 + .22 * ease(s / .38);
    g.scale(k, k);
    g.fillStyle = '#061933';
    g.beginPath();
    g.arc(0, 0, 43, 0, 2 * PI);
    g.fill();
    g.lineWidth = 4;
    for (const dir of [-1, 1]) {
      const a = s * .72 + dir * PI / 2;
      g.beginPath();
      g.arc(0, 0, 49, a, a + PI * .87);
      g.strokeStyle = dir === 1 ? '#9cffff' : '#ffe6ab';
      g.stroke();
    }
    g.fillStyle = '#fff';
    for (const y of [-12, 5]) g.fillRect(-19, y, 38, 7);
    g.restore();
  }
  function viewLayer(rig, t, total) {
    const { shot, positions: p } = rig;
    g.clearRect(0, 0, 1600, 900);
    if (night && state==='ready') return night.opening(g,rig,t,quality);
    if (rig.awards) return night.ceremony(g,rig,t,quality);
    if (rig.faceOff) {
      night.faceOff(g,rig,t,quality);
      contact(rig);
      return;
    }
    if (rig.crossing!=null) {
      const line=800-(rig.crossing-1.5)*144;
      g.fillStyle='#0a3568';g.fillRect(0,0,1600,670);
      for(let j=0;j<29;j++)for(let k=0;k<3;k++) {
        g.fillStyle=(j+k)%2 ? '#164377' : '#ceeaff';
        g.fillRect(line+k*22,22*j,22,22);
      }
      return;
    }
    if (rig.verify && rig.audit) return night.audit(g,t,quality);
    if (rig.ceremonyFocus) {
      const progress=clamp(rig.age/releaseSeconds);
      night.focus(g,rig,t,progress);
      return;
    }
    const stop = !p[0].pace;
    const dark = g.createLinearGradient(0, 0, 0, 204);
    dark.addColorStop(0, 'rgba(0,14,50,.36)');
    dark.addColorStop(0.6, 'rgba(0,19,48,.07)');
    dark.addColorStop(1, 'rgba(0,27,54,0)');
    if (shot === 'overhead') {
      const b = g.createLinearGradient(0, 18, 0, 594);
      b.addColorStop(0, '#092856');
      b.addColorStop(0.4, '#5997bb');
      b.addColorStop(0.71, '#9be1f7');
      b.addColorStop(1, '#a0cbee');
      g.fillStyle = b;
      g.fillRect(0, 0, 1600, 620);
      // Batch the etched lines by stroke instead of issuing 153 draws.
      g.beginPath();
      for (let j = 0; j < 140 * quality; j++) {
        const y = 170 + frac(j * 1.243) * 390,
          x = frac(j * 0.334 - travel * 0.112) * 2400 - 660;
        g.moveTo(x, y);
        g.bezierCurveTo(x + 368, y + 12, x + 597, y - 43, x + 852, y + sin(j) * 53);
      }
      g.strokeStyle = '#ffffff2a';
      g.lineWidth = 0.58;
      g.stroke();
      g.beginPath();
      for (let j = 0; j < 13; j++) {
        const x = frac(j / 13 - travel * 0.17) * 1800 - 100;
        g.moveTo(x + 51, 152);
        g.lineTo(x - 23, 617);
      }
      g.strokeStyle = '#ffffff4f';
      g.lineWidth = 3;
      g.stroke();
      g.save();
      g.globalAlpha = 0.34;
      for (let j = 0; j < 10; j++) {
        let v = frac(j * 0.1 - travel * 0.18) * 1700 - 100,
          y = 360;
        g.fillStyle = '#102341';
        g.beginPath();
        g.ellipse(v, y, 9, 6, 0, 0, PI * 2);
        g.fill();
      }
      for (let j = 0; j < 12; j++) {
        const v = frac(j / 12 - travel * 0.15) * 2100 - 310;
        for (let k of [154, 567]) {
          pathLine(g, '#d3fafa', 4, [
            [v, k],
            [v + 31, k - 12],
            [v - 4, k - 24],
          ]);
          pathLine(g, '#ecf7ff', 4, [
            [v + 23, k],
            [v + 54, k - 12],
            [v + 19, k - 24],
          ]);
        }
      }
      g.restore();
      if (expected - total < 3) {
        g.save();
        g.translate(1350, 136);
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 48, 472);
        g.fillStyle = '#092150';
        for (let j = 0; j < 20; j++) g.fillRect(24 * (j % 2), 24 * j, 24, 24);
        g.restore();
      }
    }
    lamps.reduced = !enabled();
    if (shot !== 'reveal' && shot !== 'podium')
      light?.(g,t,shot,rig.pan*16,rig.zoom,quality,0,lamps);
    if (state === 'ready') {
      const shade = g.createRadialGradient(800,304,130,800,304,492);
      shade.addColorStop(0,'#001335f5');
      shade.addColorStop(.56,'#002055bb');
      shade.addColorStop(1,'#00245200');
      g.fillStyle = shade;
      g.fillRect(0,0,1600,605);
      for (let i=0;i<3;i++) {
        const x = 800+(i-1)*39, y = 175+Math.abs(i-1)*7;
        const r = (i===1 ? 13 : 8)*(1+.13*sin(2.6*t-i));
        g.fillStyle='#ffde78';
        g.beginPath();
        for (let j=0;j<10;j++) {
          const a=j*PI/5-PI/2, length=j%2 ? .5*r : r;
          g.lineTo(x+length*cos(a),y+length*sin(a));
        }
        g.fill();
      }
      for (let i=0;i<2;i++) {
        const x=p[i].x;
        g.save();
        g.translate(x,533);
        g.scale(1,.17);
        const pool=g.createRadialGradient(0,0,9,0,0,220);
        pool.addColorStop(0,'#effeffcc'); pool.addColorStop(.85,tints[i]+'56'); pool.addColorStop(1,'#fff0');
        g.fillStyle=pool; g.fillRect(-220,-220,440,440);
        g.strokeStyle='#fffddc'; g.lineWidth=4;
        for(const dir of [0,1]) {
          const a=dir*PI+t*.76;
          g.beginPath();g.arc(0,0,195,a,a+2.06);g.stroke();
        }
        g.restore();
      }
    }
    if (!stop && enabled() && (shot === 'wide' || shot === 'overhead')) {
      for (const { x, y, size, phase } of p) {
        for (let k of [-1, 1]) {
          g.beginPath();
          for (let j = 0; j <= 25; j++) {
            const back = j * 13,
              r = phase - j * 0.21;
            const h = y + 7 + k * (7 + 5 * cos(r)) * size + sin(r) * 4;
            if (j === 0) g.moveTo(x, h);
            else g.lineTo(x - back, h);
          }
          g.strokeStyle = '#ffffff85';
          g.lineWidth = 1.25;
          g.stroke();
        }
      }
    }
    if (shot === 'wide' || shot === 'overhead') {
      for (let i = 0; i < 2; i++) {
        const { x, y } = p[i],
          c = tints[i];
        pathLine(g, '#ffffffb0', 3, [
          [0, y + 34],
          [1600, y + 34],
        ]);
        const trail = g.createLinearGradient(0, 0, x, 0);
        trail.addColorStop(0, c + '55');
        trail.addColorStop(0.83, c);
        trail.addColorStop(1, c + '11');
        g.fillStyle = trail;
        g.beginPath();
        g.moveTo(0, y - 26);
        g.lineTo(x, y);
        g.lineTo(0, y + 10);
        g.fill();
        g.fillStyle = c;
        g.fillRect(0, y + 12, x, 5);
        g.save();
        g.translate(62, y - 84);
        g.transform(1, 0, -0.16, 1, 0, 0);
        g.fillStyle = '#fff';
        g.fillRect(-4, -4, 80, 71);
        g.fillStyle = c;
        g.fillRect(0, 0, 72, 63);
        g.fillStyle = 'white';
        g.textAlign = 'center';
        g.font = '800 57px Scoring,Arial';
        g.fillText(numbers[i], 35, 51, 60);
        g.restore();
      }
    } else if (shot === 'front' || shot === 'approach' || shot === 'chase' || shot === 'rail') {
      const chasing = shot === 'chase' || shot === 'rail';
      if (!rig.focal && !stop) night?.spritz(g,rig,t,quality);
      if (chasing && !stop) {
        for (const i of p[0].y < p[1].y ? [0, 1] : [1, 0]) {
          carve(rig, i, -1);
          carve(rig, i, 1);
        }
      }
      for (let i = 0; !stop && !chasing && state !== 'ready' && i < 2; i++) {
        const { x, y } = p[i], edge = 115;
        const trail = g.createLinearGradient(x - edge, 265, x, y);
        trail.addColorStop(0, tints[i] + '00');
        trail.addColorStop(0.7, tints[i] + 'b0');
        trail.addColorStop(1, tints[i] + '36');
        for (let k of [-1, 1]) {
          const off = k * 21;
          pathLine(g, trail, 6, [
            [x + off, y],
            [x - 20 + off, y - 20, x - edge * 1.47, y - 116, 748 + off, 259],
          ]);
        }
      }
      if (!stop) {
        // A low tracking camera sees ice scratches slide faster in the
        // foreground. Draw each depth band as one stroke.
        const horizon = chasing ? 247 + 27 * rig.bend - 21 * rig.drive : 267;
        if (rig.focal) edgeLines(rig, horizon);
        night?.spritz(g,rig,t,quality);
        const speed = chasing ? 1.1 + rig.drive * 0.64 - rig.bend * 0.54 : 1;
        for (let layer = 0; layer < 3; layer++) {
          g.beginPath();
          for (let j = layer; j < 87 * quality; j += 3) {
            const u = frac(travel * 0.8 + j * 0.324423),
              lane = frac(j * 0.46612) - 0.5,
              x = 800 + lane * (chasing ? 3300 : 2150) - (chasing ? 820 * u * u : 0),
              y = horizon + u * u * 389,
              dx = ((x - 800) * 0.047 - (chasing ? 117 : 26)) * u * speed;
            g.moveTo(x, y);
            g.lineTo(x + dx, y + u * 16 * speed);
          }
          g.strokeStyle = '#f1feff81';
          g.lineWidth = 0.9 + layer * 0.84;
          g.stroke();
        }
        if (shot === "rail") for (let j = 0; j < 9; j++) {
          const v = frac(j * 0.11112 + travel * 0.45),
            x = 935 - 2020 * v * v,
            y = horizon + 399 * v * v;
          g.fillStyle = '#0d2447';
          g.beginPath();
          g.ellipse(x, y, 8 + v * 18, 4 + v * 8, 0, 0, PI * 2);
          g.fill();
          g.fillStyle = '#c9e7fd';
          g.fillRect(x - 4, y - 4, 8, 2);
        }
      }
    }
    if (rig.duel) photoFinish(rig.time);
    if (!stop) contact(rig);
    g.fillStyle = dark;
    g.fillRect(0, 0, 1600, 240);
    if (shot === 'reveal') {
      g.fillStyle = '#001740ca';
      g.fillRect(0, 0, 1600, 610);
      const progress = clamp(rig.age / releaseSeconds);
      light?.(g,t,shot,0,1,quality,progress,lamps);
      countdown(progress);
      // Two identical spotlights. Even after approval, hide the result until the call.
      for (const { x, y } of p) {
        g.save();
        const beam = g.createLinearGradient(x, -12, x, y);
        beam.addColorStop(0, '#fffeda08');
        beam.addColorStop(1, '#fff4af75');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(x - 49, -12);
        g.lineTo(x + 49, -12);
        g.lineTo(x + 205, y);
        g.ellipse(x, y, 205, 32, 0, 0, PI);
        g.fill();
        g.strokeStyle = '#fff4c0';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(x, y, 205, 32, 0, 0, 2 * PI);
        g.stroke();
        g.restore();
      }
    }
    if (shot === 'podium') {
      g.fillStyle = '#0917339a';
      g.fillRect(0, 0, 1600, 620);
      g.save();
      g.globalCompositeOperation = 'lighter';
      light?.(g,t,shot,0,1,quality,0,lamps);
      // Sweep narrow follow-spots across the stands instead of flat spokes.
      for (const side of [-1,1]) {
        for (let j=0;j<3;j++) {
          const foot=1190 + side*(113+j*70);
          const top=foot + side*(180*cos(t*.62+j*.48)+130*j-80);
          const spot=g.createLinearGradient(0,0,0,540);
          spot.addColorStop(0,'#79bfff0a');
          spot.addColorStop(.65,'#ffe6a542');
          spot.addColorStop(1,'#ffd674bd');
          g.fillStyle=spot;
          g.beginPath(); g.moveTo(foot-5,550); g.lineTo(top-60,0);
          g.lineTo(top+60,0); g.lineTo(foot+5,550); g.fill();
        }
      }
      const halo = g.createRadialGradient(1190, 292, 95, 1190, 292, 266);
      halo.addColorStop(0, '#ffd24b00');
      halo.addColorStop(0.68, '#ffc84843');
      halo.addColorStop(0.73, '#ffcc498c');
      halo.addColorStop(0.755, '#fffac8ef');
      halo.addColorStop(0.81, '#ffac176d');
      halo.addColorStop(1, '#e69f1600');
      g.fillStyle = halo;
      g.fillRect(890, 0, 605, 590);
      if (enabled()) for (let i = 0; i < 5; i++) firework(t, i, rig.age);
      g.restore();
      // Concentric reflections run across the ice once at the medal reveal.
      if (enabled() && rig.age < 2.2) {
        g.save();
        g.translate(1190, 534);
        g.scale(1, .16);
        for (let j = 0; j < 3; j++) {
          const u = clamp((rig.age - .23 * j) / 1.62);
          if (!u || u === 1) continue;
          g.globalAlpha = .82 * (1 - u) * sin(PI * min(1, u * 3));
          g.strokeStyle = j === 1 ? '#ffcc63' : '#fff6d1';
          g.lineWidth = 10 * (1 - u) + 2;
          g.beginPath();
          g.ellipse(0, 0, 230 + 425 * ease(u), 212 + 190 * ease(u), 0, 0, 2 * PI);
          g.stroke();
        }
        g.restore();
      }
      laurels(rig.age);
    }
    if (!stop && enabled()) {
      if (shot === 'chase') {
        // Use the ground layer, behind both skaters and above the score bar.
        g.save();
        g.beginPath();
        g.rect(0, 230, 1600, 368);
        g.clip();
        for (let layer = 0; layer < 3; layer++) {
          g.beginPath();
          for (let j = layer; j < 54 * quality; j += 3) {
            const v = frac(travel * (0.51 + 0.22 * layer) + j * 0.618),
              x = 1850 - 1960 * v,
              y = 455 + 42 * layer + frac(j * 0.737) * 65 + v * v * 36,
              span = (58 + 49 * layer) * (1 + rig.drive - rig.bend * 0.58);
            g.moveTo(x, y);
            g.lineTo(x - span, y - span * (0.07 + rig.bend * 0.14));
          }
          g.lineWidth = 1.1 + layer;
          g.strokeStyle = '#e2fcff';
          g.globalAlpha = 0.12 + 0.085 * layer + 0.16 * rig.drive;
          g.stroke();
        }
        g.restore();
        return;
      }
      if (shot === 'approach') {
        for (let j = 0; j < 124 * quality; j++) {
          let v = frac(j * 0.57391 + travel * (0.67 + frac(j * 0.79) * 0.48)),
            rr = frac(j * 0.136712);
          let edge = j % 2 ? 1 : -1,
            x = 800 + edge * (545 + v * 333),
            y = 119 + rr * 421;
          g.globalAlpha = 0.09 + 0.37 * v;
          g.strokeStyle = j % 3 ? '#ecfcff' : '#b9f5ff';
          g.lineWidth = j % 7 === 0 ? 3 : 1.5;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (31 + v * 122) * edge, y + (y - 307) * 0.17 * v);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      g.fillStyle = '#fff';
      for (let i = 0; i < 2; i++) {
        const { x, y, size, energy, phase } = p[i];
        const kick = Math.abs(sin(phase));
        for (let j = 0; j < 52 * quality; j++) {
          const u = frac(1.36 * travel + j * 0.331482),
            d = frac(j * 0.21539),
            a = frac(j * 0.3711);
          let sideways = shot === 'approach' || shot === 'front' ? (j % 2 ? -1 : 1) : -1;
          let px = x + (u * (80 + 160 * a + energy * 130) + 15) * sideways * size;
          let py = y - 7 * size - 4 * u * (1 - u) * (13 + 36 * d + 35 * energy) * size;
          g.globalAlpha = (1 - u) * (0.46 + 0.46 * kick);
          // Irregular blade chips with a short bright edge, not floating bubbles.
          const z = (0.6 + 1.8 * d) * size;
          g.beginPath();
          g.moveTo(px - z, py + z);
          g.lineTo(px + sideways * z * (1.3 + 4 * u), py - z * 0.45);
          g.lineTo(px, py - z);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    }
  }
  // Streaks project from the same heels as the ice chips. Paint onto the ice
  // canvas directly. Copying from WebGL forced a graphics sync on each frame.
  function contact(rig) {
    const lateral = rig.shot === 'wide' || rig.shot === 'overhead';
    g.save();
    for (let i = 0; i < 2; i++) {
      const r = rig.positions[i];
      for (const foot of [-1, 1]) {
        const { x, y, weight } = blade(rig, r, i, foot);
        const k = r.size, depth = (lateral ? 17 : 29) * k;
        g.save();
        g.translate(x, y);
        g.rotate(lateral ? .06 : .04 * foot);
        g.globalAlpha = .44 * weight;
        g.fillStyle = '#04204a';
        g.beginPath();
        g.ellipse(6*k, 2*k, (lateral ? 21 : 14)*k, 2.2*k, 0, 0, 2*PI);
        g.fill();
        if (quality >= .75) {
          const shine = g.createLinearGradient(0,0,0,depth);
          shine.addColorStop(0,'#062046');
          shine.addColorStop(.46,tints[i]+'bf');
          shine.addColorStop(1,tints[i]+'00');
          g.fillStyle = shine;
          g.globalAlpha = .34 * weight;
          for (let j=0;j<9;j++) {
            const w = (12 + 4 * sin(j * 1.7 + r.phase)) * k;
            g.fillRect(6*k - w, j*depth/9 + k, w*2, depth/11);
          }
        }
        g.restore();
      }
    }
    g.restore();
  }
  // This clock shows seconds to the announcement, never intermediate votes.
  // Three lights rather than a bare 1 or 2 that could be mistaken for a winner.
  function countdown(progress) {
    g.save();
    g.translate(800,316);
    g.beginPath();
    g.roundRect(-165,-64,330,128,64);
    g.fillStyle = '#03132ce8';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#c7f9ff99';
    g.stroke();
    for (let i=0; i<3; i++) {
      const u = clamp(3*progress-i), x = (i-1)*98;
      const a = smooth(u*3);
      const glow = g.createRadialGradient(x,0,20,x,0,83);
      glow.addColorStop(0,'#fff7ae');
      glow.addColorStop(1,'#ffbc3000');
      g.globalAlpha = a*(.92-.48*u);
      g.fillStyle = glow;
      g.fillRect(x-85,-85,170,170);
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(x,0,33,0,PI*2);
      g.fillStyle = '#213855';
      g.fill();
      g.globalAlpha = a;
      g.fillStyle = '#ffdb6d';
      g.fill();
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(x,0,38,-PI/2,-PI/2+2*PI*u);
      g.strokeStyle = '#fff8d5';
      g.lineWidth = 4;
      g.stroke();
    }
    g.restore();
  }

  // Grow two engraved, two-tone laurel branches behind the skater. The
  // leading edges carry the light up from the plinth, then settle to gold.
  function laurels(age) {
    const progress = ease((age - .08) / 1.65);
    g.save();
    g.translate(1190,292);
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      const from = 1.21, length = 2.05;
      g.strokeStyle = '#ffdf86';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0,0,239,from,from-length*progress,true); g.stroke();
      for (let j=0; j<14; j++) {
        const k = j / 14;
        const open = smooth((progress - k)*8);
        if (open <= 0) break;
        g.save();
        g.rotate(from-length*k);
        g.translate(239,0);
        const size = open*(.76+.23*sin(PI*k));
        g.scale(size,size);
        for (const dir of [-1,1]) {
          g.save();
          g.scale(dir,1);
          g.rotate(dir===1 ? .86 : .56);
          const tip = dir===1 ? 61 : 48;
          g.beginPath();
          g.moveTo(0,0);
          g.quadraticCurveTo(22,-tip*.38,0,-tip);
          g.quadraticCurveTo(-13,-tip*.4,0,0);
          g.fillStyle = '#b66e22'; g.fill();
          g.beginPath();
          g.moveTo(0,0); g.quadraticCurveTo(22,-tip*.38,0,-tip);
          g.lineTo(0,0);
          g.fillStyle = progress-k<.16 ? '#fffbd8' : j%3 ? '#ffda70' : '#ffefaa';
          g.fill();
          g.restore();
        }
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }

  function firework(t, i, a) {
    const u = frac(a * 0.49 + i * 0.277 + 0.23),
      cx = [867, 1519, 1020, 1366, 725][i],
      cy = [178, 314, 56, 124, 368][i],
      dist = [190, 162, 148, 198, 189][i];
    const c = ['255,223,102', '255,177,61', '126,233,255', '255,223,127', '255,161,62'][i];
    for (let j = 0; j < 60; j++) {
      let h = ((j + i * 0.234) * 2 * PI) / 60,
        v = (0.6 + 0.5 * frac(j * 15.461)) * dist,
        rad = (1 - (1 - u) ** 2.9) * v;
      let x = cx + rad * cos(h),
        y = cy + rad * sin(h) + u * u * 91;
      g.strokeStyle = 'rgba(' + c + ',' + (1 - u) ** 1.55 + ')';
      g.lineWidth = j % 4 === 0 ? 3 : 1.65;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - (1 - u) * 24 * cos(h), y - 24 * (1 - u) * sin(h) - u * 12);
      g.stroke();
      g.fillStyle = 'rgba(255,246,190,' + (1 - u) + ')';
      g.fillRect(x - 1.3, y - 1.3, 2.6, 2.6);
    }
  }
  function spray(t, a, rig) {
    if((night && state==='ready') || rig.faceOff || rig.ceremonyFocus) return;
    if (rig.crossing!=null) return;
    if (rig.awards) return night.celebrate(ctx,rig,t,quality);
    if(night && ['chase','rail'].includes(rig.shot)) night.straight(ctx,rig,t,quality);
    const victory = rig.shot === 'podium';
    // Keep the entire pass clear of foreground confetti and flares.
    if (rig.shot === 'chase') return;
    if (victory) {
      // Four-point ink stars frame the movement without covering either face.
      const { x, y, size } = rig.positions[score[0] > score[1] ? 0 : 1];
      for (let i = 0; i < 9; i++) {
        const u = frac(a * 0.79 + i * 0.35);
        const px = x + (i % 2 ? 1 : -1) * (70 + frac(i * 0.46) * 39 + u * 12) * size;
        const py = y - size * (52 + frac(i * 0.81) * 86 + u * 21);
        const r = sin(PI * u) ** 3 * (9 + (i % 3) * 6);
        if (px < 30 || px > 1575 || py < 122 || py > 522 || (victory && px < 878)) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(0.25 * sin(t * 3 + i));
        ctx.fillStyle = i % 2 ? '#fff' : '#fff08b';
        ctx.beginPath();
        ctx.moveTo(0, -1.4 * r);
        for (let j = 0; j < 4; j++) {
          ctx.quadraticCurveTo(0, 0, j % 2 === 0 ? r : 1.4 * r, 0);
          ctx.rotate(PI / 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
    if (victory) {
      for (let j = 0; j < 180 * quality; j++) {
        const v = frac(a * (0.18 + frac(j * 0.327) * 0.19) + j * 0.7352),
          x = ((j * 592.443) % 1650) + sin(t * 3 + j) * 46,
          y = v * 900 - 200;
        if ((x < 860 && y > 135) || (x > 990 && x < 1375 && y > 37 && y < 500)) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(j + t * 3.5);
        ctx.fillStyle = ['#ffe696', '#fff8d2', '#81e0fc', '#ffb63d'][j % 4];
        ctx.fillRect(-4, -7, 10, 15 * sin(j + t * 4));
        ctx.restore();
      }
    }
    if (victory && a < 1.6) {
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 82 * quality; j++) {
          let u = clamp(a * 0.85 - frac(j * 0.73) * 0.34),
            x = 16 + u * (0.14 + frac(j * 0.185)) * 660,
            y = 573 - u * (1300 + 400 * frac(j * 0.824)) + 1080 * u * u;
          ctx.save();
          ctx.translate(i ? 1600 - x : x, y);
          ctx.rotate(t * 6 + j * 1.82);
          ctx.globalAlpha = 1 - u ** 3;
          ctx.fillStyle = ['#ffe170', '#fff5d6', '#ffc247'][j % 3];
          ctx.fillRect(-4, -13, 7, 26 * sin(j + u * 3));
          ctx.restore();
        }
    }
    if (!victory)
      for (let j = 0; j < 85 * quality; j++) {
        const x = frac(j * 0.2713 - 0.008 * t) * 1600,
          y = frac(j * j * 0.278 + t * (0.02 + 0.00021 * j)) * 600;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.42 + 0.29 * sin(j + 0.65 * t)) + ')';
        ctx.beginPath();
        ctx.arc(x, y, 1 + (j % 3) * 0.64, 0, PI * 2);
        ctx.fill();
      }
  }
  // Four transparent strips sit between the rink and the live score graphics.
  // Animate only transforms/opacity. A newer cue always owns this layer.
  const wipe = $('#wipe');
  function clearCut() {
    for (const strip of wipe.children) strip.getAnimations().forEach((a) => a.cancel());
  }
  function cut(kind, t, leader) {
    if (!enabled() || document.hidden || !wipe.animate) return;
    clearCut();
    lastCut = t;
    wipe.dataset.cut = kind;
    wipe.style.setProperty('--leader', tints[leader] || '#6de8ff');
    const split = kind === 'duel' || kind === 'gold' || kind === 'focus';
    const duration = { launch: 470, pass: 420, duel: 460, scan: 345, bell: 430,
      focus: 520, gold: 670, glide: 300 }[kind];
    const direction = kind === 'pass' && leader === 0 ? -1 : 1;
    for (const [i, pane] of Array.from(wipe.children).entries()) {
      const line = i >= 2;
      const sign = i % 2 ? 1 : -1;
      if (split) {
        const out = sign * (line ? 1.6 : 1);
        const at = (v) => 'translateX(' + out * v + '%) skewX(-13deg)';
        const peak = kind === 'gold' ? .96 : .72;
        pane.animate([
          { transform: at(35), opacity: 0 },
          { transform: at(0), opacity: line ? 1 : peak, offset: .24 },
          { transform: at(3), opacity: peak, offset: .36 },
          { transform: at(109), opacity: 0 },
        ], { duration, delay: line ? 42 : 0, easing: 'cubic-bezier(.32,.06,.18,1)' });
      } else {
        const at = (v) => 'translateX(' + (direction * v) + '%) skewX(' + (-19 * direction) + 'deg)';
        const peak = kind === 'glide' ? .29 : line ? .92 : .74;
        pane.animate([
          { transform: at(-115), opacity: 0 },
          { transform: at(-51), opacity: peak, offset: .28 },
          { transform: at(16), opacity: peak, offset: .55 },
          { transform: at(115), opacity: 0 },
        ], { duration, delay: i * (kind === 'glide' ? 14 : 29), easing: 'cubic-bezier(.27,.05,.34,1)' });
      }
    }
  }
  const racers = [0, 1].map((i) => ({ x: 220, y: 381 + 137 * i, size: 0.77, pace: 0, energy: 0, goal: 220 }));
  // Use the same racing poses on machines without hardware acceleration.
  // A numbered sprite is never reused for a different candidate number.
  const sheets = [];
  let sheetTimer;
  function loadSheets() {
    if (dead || gl || numbers[0] !== 1 || numbers[1] !== 2) return;
    for (const i of [0, 1]) {
      if (sheets[i]) continue;
      const image = sheets[i] = new Image();
      image.decoding = 'async';
      image.onload = () => { if (!dead && !gl && !raf) restart(); };
      image.src = 'track/racer-' + (i + 1) + '.webp';
    }
  }
  function fallback(r, i, rig) {
    if (r.size<=0 || r.x > 1720) return;
    const sheet = sheets[i];
    if (numbers[i] === i + 1 && sheet?.naturalWidth === 2016 && sheet.naturalHeight === 2016) {
      const top = rig.shot === 'overhead';
      const pose = r.winner ? 4 : !r.pace ? 5 : top ? 3 : (rig.shot === 'chase' || rig.shot === 'rail') ? 2 : rig.shot === 'wide' ? 1 : 0;
      const frame = 24 * pose + Math.floor(24 * frac(r.phase / (2 * PI)));
      const scale = r.size / (r.winner ? 2.08 : 2.53);
      const y = r.winner ? 443 : top ? 464 : 532;
      ctx.drawImage(sheet, (frame % 12)*168, Math.floor(frame/12)*168, 168, 168,
        r.x - 288 * scale, r.y - y * scale, 576 * scale, 576 * scale);
      return;
    }
    // Number-safe vector fallback while an atlas loads or if a file is missing.
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(r.size, r.size);
    function arc(x, y, rx, ry, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, PI * 2);
      ctx.fill();
    }
    const gold = '#ffd75f',
      dark = '#061735';
    if (r.winner) {
      arc(0, 6, 104, 17, dark);
      arc(0, 0, 104, 14, gold);
    }
    arc(0,0,62,7,'#03113460');
    const fill=tints[i],wave=sin(r.phase)*r.pace;
    for (const s of [-1,1]){
      const x=s*18+wave*14,y=-12-max(0,s*wave)*11;
      arc(x,y,13,9,dark);arc(x,y+9,17,2,'#e3edff');
    }
    ctx.rotate(wave*.12);
    arc(0,-43,38,24,'white');arc(0,-55,45,23,fill);
    for(const s of [-1,1])arc(s*43,-55+s*12*wave,11,18,'#fffcf6');
    const shade=ctx.createRadialGradient(-21,-123,6,0,-101,51);
    shade.addColorStop(0,'white');shade.addColorStop(.73,'#fff9f0');shade.addColorStop(1,'#e7d6cd');
    arc(0,-102,50,39,shade);
    for(const s of [-1,1]){
      arc(47*s,-100,13,19,fill);
      arc(17*s,-103,3.4,6,dark); arc(27*s,-94,7,4,'#ffb3ac');
    }
    arc(0,-91,7,5,'#671c28');arc(0,-89,4,2,'#ffac99');
    const tip=15*sin(r.phase*.6);
    ctx.strokeStyle='#ffe5a1';ctx.lineWidth=1.4;ctx.beginPath();
    ctx.moveTo(0,-141);ctx.quadraticCurveTo(-30,-160,tip,-168);ctx.stroke();
    ctx.fillStyle='#ffe38e';ctx.shadowColor='#ffb636';ctx.shadowBlur=10;
    ctx.beginPath();
    for(let j=0;j<8;j++){
      const a=j*PI*.25,d=(j%2?5:13)*(1+r.energy*.4);
      ctx.lineTo(tip+d*cos(a),-168+d*sin(a));
    }
    ctx.fill();ctx.shadowBlur=0;
    ctx.font='italic 900 25px Arial';ctx.textAlign='center';ctx.fillStyle='white';
    ctx.fillText(numbers[i],0,-45,40);
    ctx.restore();
  }

  function hideFilm() {
    clearTimeout(filmTimer);
    filmRunning = false;
    introFilm.classList.remove('running');
    introFilm.pause();
  }
  function openFilm() {
    // The film shows specific bib numbers. Other numbers use live 3D throughout.
    if (
      played ||
      !enabled() ||
      total ||
      numbers[0] !== 1 ||
      numbers[1] !== 2 ||
      !['ready', 'start', 'counting'].includes(state)
    )
      return;
    played = true;
    filmRunning = true;
    introFilm.muted = true;
    introFilm.currentTime = 0;
    filmTimer = setTimeout(hideFilm, 1800);
    introFilm.play().catch(hideFilm);
  }
  introFilm.onplaying = () => {
    if (!filmRunning || total || !enabled()) return hideFilm();
    clearTimeout(filmTimer);
    filmTimer = setTimeout(hideFilm, 6400);
    introFilm.classList.add('running');
  };
  introFilm.onended = introFilm.onerror = hideFilm;
  function dispose() {
    if (gl) gl.dispose();
    gl = null;
    canvas.hidden = true;
  }
  function lose(event) {
    event.preventDefault();
    failed = true;
    dispose();
    restart();
  }
  function restore() {
    failed = false;
    restart();
  }
  canvas.addEventListener('webglcontextlost', lose);
  canvas.addEventListener('webglcontextrestored', restore);

  // Limit pixels BEFORE scaling. Otherwise 4K projectors run at the same
  // maximum resolution even after the quality controller steps down.
  const pixelBudget = () => min(gl ? 2048 : 1440, $stage.clientWidth * (window.devicePixelRatio || 1));
  function size() {
    const budget=pixelBudget();
    const target = max(1, Math.round(max(min(budget,1280),budget*resolution)));
    if (width !== target) {
      width = target;
      for (const context of [g, ctx]) {
        context.canvas.width = width;
        context.canvas.height = Math.round((width * 9) / 16);
        context.setTransform(width / 1600, 0, 0, context.canvas.height / 900, 0, 0);
      }
      gl?.resize(width);
    }
  }
  function resetSamples() {
    frameCost = pressure = stable = 0;
  }
  // Budget particles before removing pixels. A cold shader, a tab wake-up or
  // a voice cue is not sustained pressure. Do not rebuild targets on a reveal.
  function adapt(elapsed) {
    if (elapsed > 150 || elapsed <= 0) return;
    const voting = total > 0 && expected - total > 5 &&
      !['review','pause','announce','win'].includes(state);
    frameCost += (Math.min(65, elapsed) - frameCost) * (1 - Math.exp(-elapsed/360));
    pressure = frameCost > 35 ? pressure + elapsed : max(0, pressure - elapsed);
    stable = frameCost < 23 ? stable + elapsed : 0;
    if (pressure > 1300) {
      if (quality > .5) quality -= .25;
      else if (voting && resolution > .75) resolution -= .125;
      else return;
    } else if (stable > 8500 && voting) {
      if (resolution < 1) resolution += .125;
      else if (quality < 1) quality += .25;
      else return;
    } else return;
    resetSamples();
    size();
  }
  function frame(now, immediate = false) {
    raf = 0;
    if (dead || document.hidden) return;
    const moving = enabled();
    if (moving) raf = requestAnimationFrame(frame);
    const elapsed = last === null ? 0 : now - last;
    if (!immediate && last !== null && elapsed < 8) return;
    if (introFilm.classList.contains('running')) {
      resetSamples();
      last = null;
      return;
    }
    if (!immediate && last !== null) adapt(elapsed);
    const dt = moving ? min(.095, max(0, elapsed / 1000)) : 0;
    last = moving ? now : null;
    const age = moving ? max(0, (now - entered) / 1000) : 6;
    const t = moving ? now / 1000 : 0;
    ctx.clearRect(0, 0, 1600, 900);
    const follow = moving ? 1 - Math.exp(-dt * 5.4) : 1;
    const decay = moving ? Math.exp(-dt * 3.7) : 0;
    for (const r of racers) {
      r.x += (r.goal - r.x) * follow;
      r.energy *= decay;
    }
    const rig = direct(t, age, dt, total, state, !moving);
    if(rig.inBowl||rig.court)g.clearRect(0,0,1600,900);
    else viewLayer(rig, t, total);
    if (gl) {
      try {
        gl.frame(rig.positions, t, rig);
      } catch {
        failed = true;
        dispose();
        loadSheets();
      }
    }
    if (!gl) {
      if(rig.inBowl||rig.court) viewLayer(rig,t,total);
      for (const i of rig.positions[0].y < rig.positions[1].y ? [0,1] : [1,0]) {
        const r = rig.positions[i];
        if (r.size) fallback(r, i, rig);
      }
    }
    if(rig.inBowl && gl) {
      const edge=ctx.createLinearGradient(0,0,0,160);
      edge.addColorStop(0,'rgba(0,9,34,.75)');edge.addColorStop(.65,'rgba(0,12,33,.28)');
      edge.addColorStop(1,'rgba(0,13,37,0)');
      ctx.fillStyle=edge;ctx.fillRect(0,0,1600,160);
      if(rig.passing)night?.straight(ctx,rig,t,quality);
      if(moving)night?.glide(ctx,rig,t);
    } else if (moving) spray(t, age, rig);
    if (moving && rig.trick) night?.duelEffects?.(ctx,rig,quality);
    if (moving && rig.inBowl && !rig.trick && rig.crossing==null) night?.credit(ctx,rig);
    if (rig.crossing!=null || (rig.audit && moving)) night?.finish(ctx, t-finishAt);
  }
  function stopEffects() {
    for (const layer of [bank, side, canvas, g.canvas]) {
      layer.getAnimations().forEach((a) => a.cancel());
    }
    clearCut();
    bank.style.transform = side.style.transform = '';
  }
  function restart() {
    cancelAnimationFrame(raf);
    if (dead || !numbers.length) return;
    if(!enabled() || document.hidden)action?.stop();
    if (!enabled() || document.hidden) {
      finishAt=-Infinity;
      last = null;
      resetSamples();
      hideFilm();
      stopEffects();
    }
    if (!gl && !failed && window.THREE && window.createRacers) {
      try {
        gl = window.createRacers(THREE, canvas, numbers);
        canvas.hidden = false;
        width = 0;
      } catch {
        failed = true;
        dispose();
      }
    }
    clearTimeout(sheetTimer);
    if (!gl) {
      if (failed || reduce.matches) loadSheets();
      else sheetTimer = setTimeout(loadSheets, 750);
    }
    size();
    if (last === null) { previousShot = ''; director.reset(); }
    frame(performance.now(), true);
  }
  let ballotAt=-Infinity, ballotSide=-1, releaseSeconds = 2.9;
  function update(data) {
    if (data.releaseSeconds) releaseSeconds = data.releaseSeconds;
    const first = !numbers.length,
      mode = data.mode;
    if (numbers.some((n, i) => n !== data.numbers[i])) {
      dispose();
      played = false;
    }
    numbers = data.numbers;
    const now = performance.now(),
      prev = state;
    if (mode!=='review' || !enabled() || document.hidden) finishAt=-Infinity;
    else if (data.finish && prev!=='review' && !first && total>0) {
      finishAt=now/1000; finishArc=travel*.45+1.32+.27; finishStep=stride;
    }
    lamps.expected = data.expected;
    lamps.total = mode === 'ready' ? 0 : data.total;
    const hidden = !data.counts;
    const next = hidden ? [0, 0] : data.counts.slice(0, 2);
    const count = hidden ? 0 : data.total;
    if (!count || !total || mode==='pause' || mode==='review') director.reset();
    if (filmRunning && (count || !['ready', 'start', 'counting'].includes(mode))) hideFilm();
    if (mode === 'ready' && prev !== 'ready') played = false;
    if (
      !played &&
      !count &&
      ['ready', 'start', 'counting'].includes(mode) &&
      enabled() &&
      numbers[0] === 1 &&
      numbers[1] === 2 &&
      !introFilm.hasAttribute('src')
    ) {
      introFilm.src = 'opening.mp4';
      introFilm.preload = 'auto';
    }
    if (first || mode !== prev || data.newEvent) entered = now;
    // Restart a portrait on a genuine tie, not every view refresh.
    if ((mode === 'turn' || mode === 'tie') && mode !== prev) previousShot = '';
    const oldTotal = total;
    const corrected = count < oldTotal || next.some((v, i) => v < score[i]);
    if(!count || first)action?.reset();
    const racing=!hidden && !first && enabled() && !document.hidden && !corrected &&
      mode!=='pause' && mode!=='review' && mode!=='win' && count>0 && count<data.expected;
    if(!racing)action?.stop();
    else if(count>oldTotal && prev!=='review' && prev!=='pause' && data.cue) {
      const lead=next[0]===next[1]?-1:Number(next[1]>next[0]);
      action?.start(data.cue,now/1000,lead);
    }
    if (!racing) ballotAt=-Infinity;
    else if(count>oldTotal && prev!=='review' && prev!=='pause'){
      ballotAt=now/1000;
      const a=next[0]-score[0],b=next[1]-score[1];
      ballotSide=a+b===1 && count-oldTotal===1 ? Number(b>0) : -1;
    }
    state = mode;
    total = count;
    expected = hidden ? 0 : data.expected;
    // The count never waits for the picture. Only confirmed results get gold.
    if (mode === 'announce' && !first && prev !== mode) {
      // During the drumroll the server totals are intentionally out of view.
      cut('focus', now / 1000, -1);
    } else if (hidden || !enabled() || !count || corrected) {
      clearCut();
    } else if (!first && !document.hidden) {
      const t = now / 1000, leader = next[0] === next[1] ? -1 : next[0] > next[1] ? 0 : 1;
      if (prev === 'announce' && mode === 'win' && count === expected && leader !== -1) {
        cut('gold', t, leader);
      } else if (count > oldTotal && prev !== 'pause' && prev !== 'review') {
        if (mode === 'turn' && data.newEvent) cut('pass', t, leader);
        else if (mode === 'review' && count === expected) cut('bell', t, leader);
        else if (oldTotal === 0 && count === 1) cut('launch', t, leader);
        else if (mode === 'five') cut('bell', t, leader);
        else if (['quarter', 'half', 'ten'].includes(mode) && t-lastCut>2.4) cut('scan', t, leader);
        else if (mode === 'tie' && prev !== mode && t - lastCut > 6) cut('duel', t, leader);
      }
    }
    for (let i = 0; i < 2; i++) {
      const r = racers[i];
      if (hidden || corrected || next[i] < score[i] || mode === 'win') r.energy = 0;
      else if (next[i] > score[i] && count > oldTotal) r.energy = 1;
      r.goal = 249 + (1089 * next[i]) / max(1, expected - total + max(...next));
      if (hidden || first || !total || prev === 'win' || !enabled()) {
        r.x = r.goal;
        r.energy = 0;
      }
    }
    score = next;
    const needsScene = !gl && !failed && window.THREE && window.createRacers;
    // Refresh static shots too, including corrections in reduced-motion mode.
    // A running loop consumes the latest state at the next paint. Avoid
    // drawing two full scenes in a single refresh on every change of lead.
    if (!raf || needsScene || !enabled() || !previousShot || hidden || mode==='win' && prev!==mode) restart();
  }
  const watch = new ResizeObserver(restart);
  watch.observe($stage);
  document.addEventListener('visibilitychange', restart);
  reduce.addEventListener('change', restart);
  return {
    update,
    openFilm,
    refresh: restart,
    connection(lost) {
      if (lost !== disconnected) {
        disconnected = lost;
        restart();
      }
    },
    destroy() {
      dead = true;
      clearTimeout(sheetTimer);
      for (const sheet of sheets) sheet.onload = null;
      cancelAnimationFrame(raf);
      stopEffects();
      watch.disconnect();
      reduce.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
      canvas.removeEventListener('webglcontextlost', lose);
      canvas.removeEventListener('webglcontextrestored', restore);
      hideFilm();
      introFilm.onerror = introFilm.onended = introFilm.onplaying = null;
      introFilm.removeAttribute('src');
      introFilm.load();
      dispose();
    },
  };
};
