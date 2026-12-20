/* Shared by the opening film and the live cameras. Coordinates are in the
   1600 × 603 rink. No election data is used to colour either lane. */
window.createRinkLight = function () {
  'use strict';
  const { sin, PI, min, max } = Math;
  const frac = n => n - Math.floor(n);
  const flare = (rgb) => {
    const lamp = document.createElement('canvas');
    lamp.width = lamp.height = 96;
    const brush = lamp.getContext('2d');
    const glow = brush.createRadialGradient(48,48,0,48,48,48);
    for (const [at, a] of [[0,1],[.08,.82],[.22,.39],[.53,.12],[1,0]])
      glow.addColorStop(at, 'rgba(' + rgb + ',' + a + ')');
    brush.fillStyle = glow;
    brush.fillRect(0,0,96,96);
    return lamp;
  };
  const cool = flare('119,221,255'), warm = flare('255,173,51'), white = flare('255,255,236');

  // Cache glass and broken reflections in rink space, independent of camera motion.
  const strip = document.createElement('canvas');
  strip.width = 3200;
  strip.height = 240;
  const ink = strip.getContext('2d');
  ink.scale(2, 2);
  const glass = (top, middle, bottom) => {
    const lens = ink.createLinearGradient(0, -5, 0, 5);
    lens.addColorStop(0, top);
    lens.addColorStop(.48, middle);
    lens.addColorStop(1, bottom);
    return lens;
  };
  const dark = glass('#60859e', '#17344f', '#315672');
  const frost = glass('#ffffff', '#bafaff', '#48ceef');
  const gold = glass('#fffee8', '#ffe8a1', '#ffa82e');
  let painted = '', previous = 0, capacity = 0, pulse = -Infinity;

  function boards(g, time, angle, progress, stamp) {
    const { expected, total, reduced } = progress || {};
    if (!Number.isSafeInteger(expected) || expected <= 0 || !Number.isFinite(total)) {
      capacity = 0;
      pulse = -Infinity;
      return;
    }
    const count = min(expected, max(0, Math.floor(total)));
    const cells = min(expected, 100);
    const lit = expected <= 100 ? count : Math.floor(count * cells / expected);
    const final = angle === 'podium', reveal = angle === 'reveal';
    const flat = angle === 'wide' || angle === 'overhead';
    const y = angle === 'overhead' ? 144 : flat ? 254 : 224;
    const pitch = min(36, 1152 / max(1, cells - 1));
    const width = min(22, pitch * .81);
    const position = i => 800 + pitch * (i - (cells - 1) / 2);
    const bend = x => flat ? 0 : -32 * (1 - x / 1600) ** 5 - 4 * (x / 1600) ** 6;
    const tint = final ? warm : cool;

    // A correction cancels the afterglow immediately. Cuts never restart it.
    if (expected !== capacity || reduced || reveal || final || lit < previous || time < pulse)
      pulse = -Infinity;
    else if (lit > previous) pulse = time;
    capacity = expected;
    previous = lit;

    const key = [cells, lit, flat, final].join('/');
    if (key !== painted) {
      ink.clearRect(0, 0, 1600, 120);
      for (let i = 0; i < cells; i++) {
        const x = position(i), on = i < lit;
        ink.save();
        ink.translate(x, 32 + bend(x));
        if (on) {
          const scatter = frac(i * .618034);
          ink.drawImage(tint, -width * 1.5, -19, width * 3, 38);
          ink.globalAlpha = .28;
          ink.drawImage(tint, -width, 10, width * 2, 49 + 25 * scatter);
          ink.globalAlpha = .48;
          ink.drawImage(white, -width * .6, 18 + scatter * 13, width * 1.2, 4);
          ink.globalAlpha = 1;
        }
        // Smoked bezel, bevel and a fine catchlight on the glass.
        ink.fillStyle = '#061d36';
        ink.beginPath();
        ink.roundRect(-width / 2, -6.5, width, 13, 3);
        ink.fill();
        ink.fillStyle = on ? (final ? gold : frost) : dark;
        ink.beginPath();
        ink.roundRect(1.4 - width / 2, -5, width - 2.8, 10, 2);
        ink.fill();
        ink.fillStyle = on ? '#fff' : '#a1c4d5';
        ink.fillRect(2.5 - width / 2, -4.5, (width - 5) * .65, 1);
        ink.restore();
      }
      painted = key;
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = reveal ? .2 : final ? .61 : flat ? .96 : .88;
    g.drawImage(strip, 0, y - 32, 1600, 120);
    const age = time - pulse;
    if (age >= .72) return;
    // Echo back across counted glass only.
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < min(4, lit); j++) {
      const u = (age - .075 * j) / .49;
      if (u < 0 || u >= 1) continue;
      const x = position(lit - 1 - j), h = y + bend(x);
      const power = sin(PI * Math.sqrt(u)) / (1 + j * 1.7);
      stamp(cool, x, h, 69, 58, .89 * power);
      stamp(white, x, h, 84, 6, power);
      stamp(cool, x, h + 37, 24, 83, .64 * power);
    }
  }

  return function light(g, time, angle, pan, scale, quality, build = 0, progress) {
    const final = angle === 'podium', ready = angle === 'reveal';
    const wide = angle === 'wide', overhead = angle === 'overhead';
    const lamp = final ? warm : cool;
    const rail = x => wide ? 264 : 222 - 57 * (1 - x / 1600) ** 5;
    const stamp = (sprite, x, y, w, h, alpha) => {
      g.globalAlpha = alpha;
      g.drawImage(sprite, x-w/2, y-h/2, w, h);
    };
    g.save();
    g.beginPath();
    g.rect(0,0,1600,603);
    g.clip();
    // Soft reflections rake the chipped ice at a different speed from the crowd.
    g.globalCompositeOperation = 'lighter';
    if (!overhead) {
      g.translate(800+pan,302);
      g.scale(scale,scale);
      g.translate(-800,-302);
    }
    if (overhead || progress?.reduced) {
      if (!progress?.reduced) for (let i = 0; i < 5; i++) {
        const x = frac(i / 5 - time * .071) * 2420 - 410;
        stamp(cool, x, i % 2 ? 185 : 542, 680, 640, .27);
        stamp(white, x, i % 2 ? 153 : 570, 380, 13, .6);
      }
      boards(g, time, angle, progress, stamp);
      g.restore();
      return;
    }
    // A new wave of light travels round the boards every four seconds.
    for (const side of [-1,1]) {
      const origin = 800 + side * (wide ? 628 : 569);
      const floor = rail(origin);
      const blades = final ? 5 : 3;
      for (let j=0; j<blades; j++) {
        const base = origin + side * (j-1) * 40;
        const aim = base - side * (213 + j*102 + 234*sin(.76*time + .28*j)) + pan*.35;
        const beam = g.createLinearGradient(base, floor, aim, -40);
        beam.addColorStop(0, final ? '#ffb845' : '#8bdcff');
        beam.addColorStop(1, '#dffcff00');
        g.fillStyle = beam;
        g.globalAlpha = final ? .53 : ready ? .18 : .21;
        g.beginPath();
        g.moveTo(base-3,floor-12);
        g.lineTo(aim-63,-40);
        g.lineTo(aim+63,-40);
        g.lineTo(base+3,floor-12);
        g.fill();
        stamp(white,base,floor-12,38,26,.65);
      }
      const moving = frac(time*.26);
      const x = 800 + side * (863-920*moving);
      const y = rail(x);
      const shine = (ready ? .14 : .78) * sin(moving * PI);
      stamp(lamp, x, y, 490, 66, shine);
      stamp(white, x, y, 435, 9, shine);
      stamp(lamp, x + side*49 - pan*.6, y+172, 171, 486, shine*.41);
      if (ready || final) {
        stamp(lamp,origin,floor-22,670,410,final ? .54 : .27*build);
        stamp(lamp,origin+side*46,floor+165,270,620,final ? .42 : .31*build);
      }
    }

    // Independent pin lights in the stands. Keep them well below the titles.
    for (let j=0; j<135*quality; j++) {
      const x = frac(j*.618034) * 1600;
      const y = rail(x) - 18 - frac(j*.3899)*(wide ? 71 : 22+63*((x-800)/800)**2);
      const value = .5+.5*sin(2.4*time+18*frac(j*.3251)+x*.008);
      if (value < .3) continue;
      const r = 3 + 13*value**3;
      stamp(final || j%4===0 ? lamp : white,x,y,r*1.55,r,(ready ? .36 : .82)*value);
    }
    boards(g, time, angle, progress, stamp);
    g.restore();

    // Three depths of snow with gentle side drift in the near field.
    if (final) return;
    g.save();
    for (let j=0;j<43*quality;j++) {
      const depth = (j%3+1)/3, speed = 17 + depth*31;
      const y = frac(j*.7321 + time*speed/720) * 720 - 65;
      const x = frac(.277*j + sin(time*.36+j)*.016 - time*.012*depth + pan*.001*depth) * 2000 - 200;
      if (y<70 || y>589 || (x>225 && x<1375)) continue;
      const r = 9+depth**3*35;
      stamp(white,x,y,r,r,.24*depth * sin(PI*(y-70)/519));
    }
    g.restore();
  };
};
