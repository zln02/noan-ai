/* Orthographic rink. No ballots or candidate names enter the WebGL scene. */
window.createRacers = function (T, canvas, numbers) {
  'use strict';
  const { sin, cos, PI, abs, min, max } = Math;
  const tints = ['#005aff', '#ff183e'];

  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-800, 800, 450, -450, 1, 5000);
  camera.position.set(0, 465, 2400);
  camera.lookAt(0, 0, 0);
  const world = new T.Group();
  scene.add(world);
  const aim = new T.Vector3(),
    look = new T.Quaternion();
  function cameraRig(a) {
    const pitch = a.pitch,
      yaw = a.yaw;
    camera.position.set(2400 * sin(yaw) * cos(pitch), 2400 * sin(pitch), 2400 * cos(yaw) * cos(pitch));
    camera.lookAt(0, 0, 0);
    camera.rotateZ(a.roll);
    look.copy(camera.quaternion);
  }
  function pin(obj, x, y, depth) {
    aim.set(x - 800, 450 - y, depth).applyQuaternion(look);
    obj.position.copy(aim);
  }
  scene.add(new T.HemisphereLight(0xfffafa, 0xbcd9ff, 0.53));
  function light(c, i, pos) {
    const l = new T.DirectionalLight(c, i);
    l.position.set(...pos);
    scene.add(l);
  }
  light(0xfff4df, 0.7, [-0.5, 1, 0.6]);
  light(0xc8f4ff, 1.28, [1, 0.4, -1]);
  light(0xc0dcff, 0.19, [1, -0.2, 1]);
  const grey = 0x18325e,
    navy = 0x081633,
    gold = 0xffb512,
    white = 0xf4fbff,
    materials = new Map();
  const group = (p) => {
    let o = new T.Group();
    p.add(o);
    return o;
  };
  // A cool ink edge, a two-step mid-tone and a soft rim from the rink lights.
  // Shade the existing meshes in one pass so the edge tracks the actual pose.
  function cel(color) {
    const material = new T.MeshPhongMaterial({
      color: new T.Color(color).convertSRGBToLinear(),
      shininess: color === gold ? 54 : 35,
      specular: 0x131626,
    });
    material.onBeforeCompile = (shader) => {
      const output = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
      shader.fragmentShader = shader.fragmentShader.replace(
        output,
        `
        float face = clamp(normal.z,0.,1.);
        float key = dot(normal,normalize(vec3(-.55,.78,.52)));
        float band = smoothstep(.10,.17,key) * .13 + smoothstep(.58,.64,key) * .11;
        vec3 ink = vec3(.003,.010,.040);
        vec3 paint = mix(outgoingLight,diffuseColor.rgb, .14) * (.86+band);
        paint += vec3(.33,.52,.79) * smoothstep(.35,.86,normal.x+.55*normal.y) * pow(1.-face,1.6);
        paint = mix(ink,paint,smoothstep(.12,.235,face));
        gl_FragColor = vec4(paint, diffuseColor.a);
      `
      );
    };
    return material;
  }
  function shape(p, geo, color, xyz, s = [1, 1, 1]) {
    if (!color.isMaterial && !materials.has(color)) materials.set(color, cel(color));
    let o = new T.Mesh(geo, color.isMaterial ? color : materials.get(color));
    o.position.set(...xyz);
    o.scale.set(...s);
    p.add(o);
    return o;
  }
  const orb = new T.SphereGeometry(1, 32, 20),
    box = new T.BoxGeometry(1, 1, 1);
  const ball = (p, c, pos, size) => shape(p, orb, c, pos, size);
  function logo(p, idx, xyz, sz, rot = 0) {
    const txt = document.createElement('canvas');
    txt.width = txt.height = 160;
    let ctx = txt.getContext('2d');
    ctx.beginPath();
    ctx.fillStyle = 'white';
    ctx.arc(80, 80, 73, 0, 7);
    ctx.fill();
    ctx.font = 'italic 1000 123px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#001941';
    ctx.fillText(idx + '', 76, 124, 115);
    const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(txt), transparent: true, depthWrite: false });
    const a = shape(p, new T.PlaneGeometry(sz, sz), m, xyz);
    a.rotation.y = rot;
    return a;
  }
  function scarf(body, c, i) {
    const N = 19,
      geom = new T.BufferGeometry(),
      pos = new Float32Array((N + 1) * 6),
      ids = [];
    for (let j = 0; j < N; j++) {
      let k = j * 2;
      ids.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    geom.setIndex(ids);
    geom.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.MeshPhongMaterial({
      color: new T.Color(c).convertSRGBToLinear(),
      side: T.DoubleSide,
      shininess: 20,
    });
    let a = shape(body, geom, m, [0, 0, 0]);
    a.frustumCulled = false;
    return (t, pace) => {
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          x = -9 - u * (56 + i * 18),
          y = 89 - 12 * u * (1 - pace) + sin(t * 7 - u * 7 + i) * 6 * u + i * 2,
          z = -8 - 32 * u + sin(t * 8 - u * 9) * 6 * u + i * 8;
        const k = 6 * j;
        pos[k] = pos[k + 3] = x;
        pos[k + 1] = y;
        pos[k + 2] = z;
        pos[k + 4] = y - 10 + i * 2;
        pos[k + 5] = z + 2;
      }
      geom.attributes.position.needsUpdate = true;
      geom.computeVertexNormals();
    };
  }
  function penguin(i) {
    const col = tints[i],
      base = group(world),
      body = group(base),
      arms = [],
      feet = [];
    const sc = [scarf(body, col, 1), scarf(body, col, 0)];
    const eyes = [],
      happy = [],
      brows = [];
    const ribbon = group(body),
      medal = group(ribbon);
    const bronze = new T.MeshStandardMaterial({ color: 0xffc145, roughness: 0.26, metalness: 0.36 });
    const aureole = new T.MeshBasicMaterial({ color: 0xffe490 });
    for (let s of [-1, 1]) {
      const strap = shape(ribbon, box, 0xf3b01d, [s * 7, 78, 26], [5.5, 30, 3]);
      strap.rotation.z = s * 0.47;
      strap.rotation.x = -0.2;
    }
    medal.position.set(0, 61, 32);
    let coin = shape(medal, new T.CylinderGeometry(13, 13, 4, 40), bronze, [0, 0, 1]);
    coin.rotation.x = PI / 2;
    shape(medal, new T.TorusGeometry(11, 1.2, 8, 52), aureole, [0, 0, 3]);
    let sigil = new T.Shape();
    for (let j = 0; j < 10; j++) {
      let a = (j * PI) / 5,
        l = j % 2 ? 3.9 : 8.7;
      sigil[j ? 'lineTo' : 'moveTo'](sin(a) * l, cos(a) * l);
    }
    sigil.closePath();
    shape(medal, new T.ShapeGeometry(sigil), 0x955016, [0, 0, 3.4]);
    const holder = group(world);
    shape(holder, new T.CylinderGeometry(108, 115, 15, 64), 0x071d4c, [0, -7.8, 0]);
    shape(holder, new T.CylinderGeometry(108.5, 108.5, 2.6, 64), bronze, [0, -1.3, 0]);
    shape(holder, new T.CylinderGeometry(114, 114, 1.5, 64), aureole, [0, -12.5, 0]);
    ball(body, navy, [0, 44, 0], [32, 34, 26]);
    ball(body, col, [0, 64, 0], [36, 33, 29]);
    ball(body, white, [0, 43, 0], [34, 5, 27]);
    ball(body, col, [0, 46, 0], [34.4, 5, 28]);
    const badge = logo(body, numbers[i], [0, 64, 30.3], 37);
    for (let s of [-1, 1]) {
      let flipper = group(body);
      flipper.position.set(31 * s, 77, 0);
      ball(flipper, col, [0, -13, 0], [11, 20, 11]);
      ball(flipper, white, [0, -25, 0], [10, 6, 10]);
      ball(flipper, navy, [0, -35, 0], [9, 15, 10]);
      arms.push([flipper, s]);
      const shoe = group(base);
      shoe.position.set(s * 15, 0, 0);
      feet.push([shoe, s]);
      ball(shoe, navy, [0, 23, 1], [11, 17, 12]);
      ball(shoe, gold, [0, 14, 8], [12, 7.5, 22]);
      ball(shoe, grey, [0, 9, 9], [11.5, 3, 22]);
      shape(shoe, box, white, [0, 5, 8], [4, 7, 22]);
      shape(shoe, box, grey, [0, 2, 7], [4, 3, 59]);
      ball(shoe, grey, [0, 4, 35], [2, 3, 4]);
    }
    const head = group(body);
    head.position.set(0, 113, 0);
    ball(body, col, [0, 88, 0], [38, 9, 33]);
    ball(head, navy, [0, 0, 0], [47, 43, 42]);
    for (let s of [-1, 1]) {
      ball(head, white, [s * 15, -9, 24], [25.7, 27.5, 19]);
      const eye = group(head);
      eye.position.set(s * 17, -5, 42);
      eyes.push(eye);
      ball(eye, navy, [0, 0, 0], [6.65, 9.4, 4.5]);
      ball(eye, 0x30599a, [0, -3.5, 2.9], [4.5, 4.6, 1.28]);
      ball(eye, white, [2.65, -3.4, 4.15], [1.28, 1.35, 0.7]);
      const smile = new T.CatmullRomCurve3(
        [
          [-6, -2, 0],
          [-3, 2, 1],
          [0, 3, 1],
          [3, 2, 1],
          [6, -2, 0],
        ].map((v) => new T.Vector3(...v))
      );
      happy.push(shape(head, new T.TubeGeometry(smile, 12, 1.85, 7, false), navy, [s * 17, -5, 45]));
      const brow = ball(head, navy, [s * 17, 5.6, 43.8], [7.6, 1.7, 1.7]);
      brow.rotation.z = s * 0.32;
      brows.push(brow);
      ball(eye, white, [-1.8, 3.25, 4.4], [2.3, 2.6, 1.1]);
      ball(head, 0xff92a3, [s * 26, -16, 39], [6.4, 3, 2.5]);
    }
    const lower = ball(head, 0xf17b0e, [0, -19, 43], [10, 6, 9]);
    const mouth = ball(head, 0x60243a, [0, -19, 46], [8, 5, 7.5]);
    ball(head, gold, [0, -16, 45], [12, 5.9, 12.3]);
    ball(head, col, [0, 16, -2], [51, 36, 47]);
    // Twin markings over the helmet follow the same surface in close-ups.
    for (const side of [-1, 1]) {
      const pts = [];
      for (let j = 0; j <= 19; j++) {
        const theta = -1.4 + j * 0.115;
        pts.push(new T.Vector3(side * 6, 16 + 36.1 * Math.cos(theta), -2 + 47 * Math.sin(theta)));
      }
      shape(head, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 26, 1.3, 6, false), white, [0, 0, 0]);
    }
    ball(head, navy, [0, 9, -2], [52, 6, 48]);
    ball(head, col, [0, 13.2, -2], [53, 5.8, 49]);

    for (let s of [-1, 1]) {
      ball(head, navy, [s * 48, -1, -1], [6, 14, 15]);
      ball(head, col, [s * 49, -1, 0], [6, 11, 12]);
    }
    // Gloss and a narrow ink line read like a drawn helmet, even from the back row.
    for (const sign of [-1, 1]) {
      const glint = ball(head, 0xe3f9ff, [sign * 24, 39, 26], [7.6, 1.65, 1.7]);
      glint.rotation.z = -sign * 0.39;
      glint.rotation.y = sign * 0.53;
    }
    const patch = logo(head, numbers[i], [-21, 24, 42], 32, -0.44);
    patch.rotation.x = -0.21;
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

    let focus = 0;
    return function (d, t, rig) {
      const { x, y, size, pace, winner, energy, phase: u } = d;
      const wave = sin(u),
        swing = cos(u),
        glide = wave * wave,
        strength = rig.power * pace;
      base.visible = shade.visible = size > 0.025;
      holder.visible = winner;
      if (!base.visible) return;
      const hop = rig.age - 0.45;
      const jump = winner ? max(0, 1 - ((hop - 0.33) / 0.33) ** 2) : 0;
      const bend = winner ? max(0, 1 - abs(hop + 0.1) / 0.12) + 0.68 * max(0, 1 - abs(hop - 0.73) / 0.14) : 0;
      const smile = winner && ((rig.age > 0.46 && rig.age < 2.75) || (rig.age > 4 && rig.age % 5 > 4.1));
      const sprint = rig.shot === 'chase' && pace > 0;
      focus = pace ? focus + (Number(sprint) - focus) * (1 - Math.exp(-rig.dt * 12)) : 0;
      const breath = pace ? 0.01 * glide : 0.016 * sin(3.1 * t + i * 1.8);
      const cheer = winner ? min(1, max(0, hop * 4 + 0.5)) : 0;
      const lean = rig.bank + (i ? -0.018 : 0.018),
        face = rig.face;
      const bob = winner ? 1.7 * sin(3 * t) : pace * (1.4 - glide * 1.95);
      pin(base, x, y - jump * 19 * size, rig.shot === 'chase' ? (y - 450) * 1.48 : i * 12);
      base.rotation.order = 'YXZ';
      base.rotation.y = winner ? 0.04 * sin(t * 3) : face + wave * 0.082 * strength;
      base.scale.setScalar(size);
      body.scale.y = 1 + breath - bend * 0.075 + jump * 0.025;
      body.scale.x = 1 - breath * 0.48 + bend * 0.04;
      head.position.y = 113 + 1.3 * cos(u + 0.65) * strength;
      lower.position.y = smile ? -22.6 : -19 - focus * 0.65;
      mouth.visible = smile;
      pin(shade, x, y + 1, winner ? 52 : -285);
      shade.quaternion.copy(look);
      shade.scale.set((143 - 46 * jump) * size, (23 + 22 * rig.pitch) * size, 1);
      if (winner) {
        pin(holder, x, y, -3);
        holder.scale.setScalar(size);
        holder.rotation.y = 0.18 * t;
      }
      ribbon.visible = winner;
      badge.visible = !winner;
      medal.rotation.y = sin(t * 3.7) * 0.2;
      body.position.set(lean * 8 + strength * wave * 10, bob, 0);
      body.rotation.z = winner ? 0.055 * sin(t * 4.3) : lean + 0.12 * wave * strength - energy * 0.04;
      body.rotation.x = winner ? 0 : 0.08 + 0.25 * strength + energy * 0.12 + 0.09 * abs(lean) * strength;
      const blink = (t + i * 1.51) % 3.72;
      happy.forEach((v) => (v.visible = smile));
      eyes.forEach((v) => (v.visible = !smile));
      for (const brow of brows) {
        brow.visible = focus > 0.04 && sprint;
        brow.scale.y = max(0.1, 1.75 * focus);
      }
      for (let eye of eyes) eye.scale.y = blink > 3.56 ? max(0.08, abs(blink - 3.64) / 0.08) : 1;
      head.rotation.y = winner ? rig.yaw + 0.08 * sin(t * 2.3) : -0.33 * (face - rig.yaw) + 0.06 * cos(u * 0.5);
      if (rig.shot === 'front' && !winner && !pace) {
        head.rotation.y += (i ? -1 : 1) * 0.22 * max(0, sin(t * 1.7 - i * 0.67)) ** 3;
      }
      head.rotation.x = -rig.pitch * 0.72 - body.rotation.x * 0.5 - 0.042 + 0.025 * cos(u * 2);
      head.rotation.z = winner ? 0.06 * sin(t * 3) : -lean * 0.25 + wave * 0.035;
      for (let [arm, s] of arms) {
        arm.rotation.order = 'ZXY';
        arm.rotation.z =
          s *
            (winner
              ? 0.38 + cheer * (1.88 + 0.45 * sin(t * (s > 0 ? 6.4 : 4.9) + s * 0.45))
              : 0.29 + 0.35 * strength + 0.4 * abs(lean)) +
          0.27 * lean;
        arm.rotation.x = winner ? -0.4 : 0.28 + strength * (0.32 + 1.18 * swing * s);
      }
      for (let [shoe, s] of feet) {
        const push = s * wave * strength,
          up = max(0, -s * swing) ** 2 * strength;
        shoe.position.z = 23 * push;
        shoe.rotation.x = -0.45 * up;
        shoe.position.y = 14 * up + jump * (s > 0 ? 5 : 2);
        if (winner) shoe.rotation.x = -0.31 * jump;
        shoe.position.x = s * (15 + max(-push, 0) * 24) + lean * 16 * wave;
        shoe.rotation.y = 0.18 * s + 0.24 * push + 0.23 * lean;
        // Cross the returning skate under the centre of mass while cornering.
        shoe.position.x -= lean * up * 42;
        shoe.position.z += up * 9;
        shoe.position.y += up * 4;
        shoe.rotation.z = 0.15 * push;
      }
      const wind = u / 6.77;
      for (const flutter of sc) flutter(wind, pace);
    };
  }
  const models = [penguin(0), penguin(1)];
  function dispose() {
    scene.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.geometry.dispose();
      obj.material.map?.dispose();
      obj.material.dispose();
    });
    r.dispose();
  }
  return {
    dispose,
    resize: (w) => r.setSize(w, Math.round((w * 9) / 16), false),
    frame: (who, t, rig) => {
      cameraRig(rig);
      models.forEach((draw, i) => draw(who[i], t, rig));
      r.render(scene, camera);
    },
  };
};
