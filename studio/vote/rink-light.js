/* Shared by the opening film and the live cameras. Coordinates are in the
   1600 × 603 rink. No election data is used to colour either lane. */
window.createRinkLight = function () {
  'use strict';
  const { sin, cos, PI } = Math;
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

  return function light(g, time, angle, pan, scale, quality, build = 0) {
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
    if (overhead) {
      for (let i = 0; i < 5; i++) {
        const x = frac(i / 5 - time * .071) * 2420 - 410;
        stamp(cool, x, i % 2 ? 185 : 542, 680, 640, .27);
        stamp(white, x, i % 2 ? 153 : 570, 380, 13, .6);
      }
      g.restore();
      return;
    }
    g.translate(800+pan,302);
    g.scale(scale,scale);
    g.translate(-800,-302);
    // A new wave of light travels round the boards every four seconds.
    for (const side of [-1,1]) {
      const origin = 800 + side * (wide ? 628 : 569);
      const floor = rail(origin), hue = final || ready ? warm : cool;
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
      const shine = .78 * sin(moving * PI);
      stamp(hue, x, y, 490, 66, shine);
      stamp(white, x, y, 435, 9, shine);
      stamp(hue, x + side*49 - pan*.6, y+172, 171, 486, shine*.41);
      if (ready || final) {
        stamp(warm,origin,floor-22,670,410,final ? .54 : .27*build);
        stamp(warm,origin+side*46,floor+165,270,620,final ? .42 : .31*build);
      }
    }

    // Independent pin lights in the stands. Keep them well below the titles.
    for (let j=0; j<135*quality; j++) {
      const x = frac(j*.618034) * 1600;
      const y = rail(x) - 18 - frac(j*.3899)*(wide ? 71 : 22+63*((x-800)/800)**2);
      const value = .5+.5*sin(2.4*time+18*frac(j*.3251)+x*.008);
      if (value < .3) continue;
      const r = 3 + 13*value**3;
      stamp(final || j%4===0 ? warm : white,x,y,r*1.55,r,.82*value);
    }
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
