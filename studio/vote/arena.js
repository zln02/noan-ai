/* Flat cameras for the scoreboard views, perspective for the moving cameras. No ballots or candidate names enter the WebGL scene. */
window.createRacers = function (T, canvas, numbers) {
  'use strict';
  const { sin, cos, PI, abs, min, max } = Math;
  const tints = ['#005aff', '#ff183e'];

  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(),
    flat = new T.OrthographicCamera(-800, 800, 450, -450, 1, 5000),
    // At the rink centre both lenses frame exactly the same 1600 × 900 area.
    track = new T.PerspectiveCamera(2 * Math.atan(450 / 2400) * 180 / PI, 16 / 9, 1, 5000);
  let camera = flat;
  camera.position.set(0, 465, 2400);
  camera.lookAt(0, 0, 0);
  const world = new T.Group();
  scene.add(world);
  const aim = new T.Vector3(),
    look = new T.Quaternion();
  function cameraRig(a) {
    camera = a.focal ? track : flat;
    const pitch = a.pitch,
      yaw = a.yaw;
    camera.position.set(2400 * sin(yaw) * cos(pitch), 2400 * sin(pitch), 2400 * cos(yaw) * cos(pitch));
    camera.lookAt(0, 0, 0);
    camera.rotateZ(a.roll);
    look.copy(camera.quaternion);
  }
  function pin(obj, x, y, depth) {
    // Back-project the skate anchor so the boots stay on the scoring marks.
    const k = camera === track ? 1 - depth / 2400 : 1;
    aim.set((x - 800) * k, (450 - y) * k, depth).applyQuaternion(look);
    obj.position.copy(aim);
  }
  scene.add(new T.HemisphereLight(0xeaf5ff, 0x83b8ea, 0.49));
  function light(c, i, pos) {
    const l = new T.DirectionalLight(c, i);
    l.position.set(...pos);
    scene.add(l);
  }
  light(0xfff2dd, 0.84, [-0.5, 1, 0.6]);
  light(0xc8f4ff, 1.05, [1, 0.4, -1]);
  light(0xbdd8ff, 0.21, [1, -0.2, 1]);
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
  // One mipmapped grain map for both racers. Texture follows the UVs, so
  // down, knit and helmet highlights stay attached through a camera change.
  function fibreMap() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#888';
    g.fillRect(0, 0, 256, 256);
    let seed = 732;
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let j = 0; j < 11500; j++) {
      const x = 256 * rand(), y = 256 * rand();
      g.fillStyle = rand() > .5 ? '#ffffff60' : '#00000050';
      g.fillRect(x, y, .65 + rand(), 1.5 + rand() * 5);
    }
    const map = new T.CanvasTexture(c);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  const fibres = fibreMap();
  // The standard three.js r128 lighting pass supplies the key and ice bounce.
  // Add soft grazing light on down, and light bars reflected by lacquer/steel.
  function finish(color, surface = 'cloth') {
    const key = surface + color;
    if (materials.has(key)) return materials.get(key);
    const glossy = surface === 'shell' || surface === 'steel';
    const mat = new T.MeshPhongMaterial({
      color: new T.Color(color).convertSRGBToLinear(),
      specular: glossy ? 0x32373e : surface === 'down' ? 0x020306 : 0x07080b,
      shininess: glossy ? 92 : 19,
    });
    mat.customProgramCacheKey = () => surface;
    mat.onBeforeCompile = shader => {
      const textured = surface === 'down' || surface === 'cloth';
      const output = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
      if (textured) {
        shader.uniforms.grain = { value: fibres };
        shader.vertexShader = 'varying vec2 fabricUV;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n fabricUV = uv;'
        );
        shader.fragmentShader = 'uniform sampler2D grain; varying vec2 fabricUV;\n' + shader.fragmentShader;
      }
      const detail = glossy ? `
        vec3 ray = reflect(-eyeRay, normal);
        float line = abs(ray.y - .53 + .13 * ray.x);
        float strip = (1. - smoothstep(.012,.105,line)) * smoothstep(.10,.58,ray.x * ray.x);
        float soft = 1. - smoothstep(.04,.46,abs(ray.y-.55));
        vec3 sky = mix(vec3(.17,.26,.43),vec3(.46,.72,1.),smoothstep(-.18,.26,ray.y));
        paint += sky * (.34*edge + soft*.085 + .50*strip);
        paint += vec3(.14,.30,.51) * (1. - smoothstep(.0,.18,abs(ray.y+.64))) * .55;
      ` : textured ? `
        float fibre = texture2D(grain, fabricUV * vec2(1.9,1.)).r - .52;
        paint *= 1. + fibre * .46;
        paint += vec3(.43,.64,.93) * edge * (.26 + .36*fibre);
      ` : 'paint += vec3(.14,.23,.4) * edge;';
      shader.fragmentShader = shader.fragmentShader.replace(output, `
        vec3 eyeRay = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        float edge = pow(1. - clamp(dot(normal, eyeRay),0.,1.), 2.75);
        vec3 paint = outgoingLight;
        ${detail}
        gl_FragColor = vec4(paint, diffuseColor.a);
      `);
    };
    materials.set(key, mat);
    return mat;
  }
  function shape(p, geo, color, xyz, s = [1, 1, 1]) {
    const o = new T.Mesh(geo, color.isMaterial ? color : finish(color));
    o.position.set(...xyz);
    o.scale.set(...s);
    p.add(o);
    return o;
  }
  const orb = new T.SphereGeometry(1, 40, 26),
    detail = new T.SphereGeometry(1, 15, 10),
    box = new T.BoxGeometry(1, 1, 1);
  const ball = (p, c, pos, size) =>
    shape(p, max(...size) < 23 ? detail : orb, c, pos, size);
  const down = finish(0x111e32, 'down'), snow = finish(0xf5f8f9, 'down');
  const tread = finish(0x121f39, 'rubber'), blade = finish(0xb5cede, 'steel');
  const amber = finish(0xffa213, 'rubber');
  // Mould the mask and bill as continuous surfaces, broader at the cheeks
  // and tapered at the tip. Reuse the same geometry for both racers.
  function sculpt(fn) {
    const geometry = new T.SphereGeometry(1, 52, 34);
    const v = geometry.attributes.position;
    for (let n = 0; n < v.count; n++) v.setXYZ(n, ...fn(v.getX(n), v.getY(n), v.getZ(n)));
    geometry.computeVertexNormals();
    return geometry;
  }
  const mask = sculpt((x, y, z) => [
    x * (1 - .14 * y),
    y - .54 * max(0,y) * Math.exp(-15*x*x),
    z - .2 * x*x,
  ]);
  const beak = sculpt((x, y, z) => [x * (1 - .38 * z), y - .27*z*z, z]);
  const jersey = sculpt((x, y, z) => [x * (1 - .1*y), y, z * (1 - .10*y)]);
  const smilingEye = new T.TubeGeometry(new T.CatmullRomCurve3(
    [[-6,-2,0], [-3,2,1], [0,3,1], [3,2,1], [6,-2,0]].map(v => new T.Vector3(...v))
  ), 12, 1.95, 7, false);
  function curve(p, color, points, thick) {
    const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    return shape(p, new T.TubeGeometry(path, 12, thick, 6, false), color, [0,0,0]);
  }
  function logo(p, idx, xyz, sz, rot = 0) {
    const txt = document.createElement('canvas');
    txt.width = txt.height = 160;
    let ctx = txt.getContext('2d');
    ctx.beginPath();
    ctx.fillStyle = 'white';
    ctx.arc(80, 80, 73, 0, 7);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#c5d8f2';
    ctx.stroke();
    ctx.font = 'italic 900 122px Arial';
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
    const shell = finish(col, 'shell');
    const sc = [scarf(body, col, 1), scarf(body, col, 0)];
    const eyes = [];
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
    ball(body, down, [0, 42, 0], [32, 32, 26]);
    shape(body, jersey, col, [0, 65, 0], [36, 33, 29]);
    ball(body, navy, [0, 42, 0], [32.8, 4.1, 26.4]);
    ball(body, white, [0, 44, 0], [33.7, 4.3, 27.4]);
    ball(body, col, [0, 47.4, 0], [34.3, 5.2, 28]);
    const badge = logo(body, numbers[i], [0, 61.4, 30.3], 34);
    for (let s of [-1, 1]) {
      let flipper = group(body);
      flipper.position.set(31 * s, 77, 0);
      ball(flipper, col, [0, -13, 0], [11, 20, 11]);
      ball(flipper, white, [0, -25, 0], [10, 6, 10]);
      ball(flipper, down, [0, -35, 0], [9, 16, 10]);
      ball(flipper, navy, [0, -28, 0], [10.1, 3.8, 10.1]);
      arms.push([flipper, s]);
      const shoe = group(base);
      shoe.position.set(s * 15, 0, 0);
      feet.push([shoe, s]);
      ball(shoe, down, [0, 25, 1], [11, 19, 12]);
      ball(shoe, tread, [0, 15, 8], [12.5, 9.5, 22]);
      ball(shoe, grey, [0, 10, 9], [12, 3.6, 21.8]);
      ball(shoe, col, [0, 13.2, 10], [12.6, 3.6, 21]);
      for (const z of [-6, 20]) shape(shoe, box, blade, [0, 6.3, z], [3, 6, 6]);
      shape(shoe, box, grey, [0, 3, 7], [2.5, 3, 57]);
      shape(shoe, box, blade, [0, 1, 7], [2.6, 1.8, 58]);
      ball(shoe, blade, [0, 2.7, 35], [1.4, 2.6, 4.8]);
      for (const z of [14, 19]) {
        const lace = ball(shoe, white, [0, 23.4 - (z - 14) * .27, z], [7.4, 1.2, 1.25]);
        lace.rotation.y = z === 14 ? .17 : -.17;
      }
    }
    const head = group(body);
    head.position.set(0, 113, 0);
    head.scale.set(1.13, 1.065, 1.08);
    ball(body, col, [0, 88, 0], [38, 9, 33]);
    ball(head, down, [0, 0, 0], [47, 43, 42]);
    shape(head, mask, snow, [0,-9.9,22.4], [44.8,30.6,24.6]);
    const pupil = finish(0x0a1121, 'rubber');
    for (const s of [-1,1]) {
      const eye = group(head);
      eye.position.set(s * 16.6, -7.6, 44.4);
      ball(eye, pupil, [0, 0, 0], [8, 8.9, 4.9]);
      ball(eye, 0x355985, [0, -3.7, 3.2], [5.25, 4.25, 1.36]);
      ball(eye, white, [2.9, -3.25, 4.33], [1.46, 1.5, 0.78]);
      const glint = ball(eye, white, [-2.25, 2.4, 4.65], [2.78, 2.78, .96]);
      const happy = shape(head, smilingEye, navy, [s * 16.6, -7, 46]);
      happy.rotation.y = s * .39;
      const brow = ball(head, navy, [s * 17, 2, 45], [7.6, 1.7, 1.7]);
      const cheek = group(head);
      cheek.position.set(s * 25, -17, 41.3);
      cheek.rotation.y = s * .56;
      ball(cheek, finish(0xff7994, 'down'), [0, 0, 0], [8.4, 4.6, 2]);
      ball(cheek, 0xffeace, [-s * 2, 1, 1.95], [1.6, .9, .6]);
      eyes.push({ s, eye, glint, happy, brow, cheek });
    }
    const lower = shape(head, beak, 0xe07610, [0, -19, 46.5], [7.7, 3.6, 8.3]);
    const mouth = ball(head, 0x672520, [0, -18.8, 47.2], [6.9, 3.7, 7.6]);
    const tongue = ball(head, 0xff8391, [0, -22, 54], [4.1, 1.6, .9]);
    const upper = shape(head, beak, amber, [0, -15.7, 47], [8.55, 4.1, 9.6]);
    ball(head, shell, [0, 16, -2], [51, 36, 47]);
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
    ball(head, shell, [0, 13.2, -2], [53, 5.8, 49]);

    for (let s of [-1, 1]) {
      ball(head, navy, [s * 48, -1, -1], [6, 14, 15]);
      ball(head, shell, [s * 49, -1, 0], [6, 11, 12]);
      ball(head, tread, [s * 54.2, -1, 0], [1.3, 6.8, 7.1]);
      ball(head, blade, [s * 55, -1, 0], [1, 3.3, 3.5]);
      for (let j=0; j<3; j++) {
        const x = 17 + j*6;
        const vent = ball(head, tread, [s*x, 16 + 36*Math.sqrt(1-(x/51)**2), -4], [1.72,1.1,9.4]);
        vent.rotation.z = -s*x/65;
      }
      curve(head, tread, [[s*46,6,13],[s*43,-13,16],[s*36,-26,17],[s*22,-34,21]], 1.65);
    }
    const patch = logo(head, numbers[i], [-19, 25, 41.4], 32, -0.39);
    patch.rotation.x = -0.33;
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
      const closing = rig.curtain != null && rig.shot === 'front' && !winner && !pace;
      const idle = !closing && rig.waiting ? rig.age % 10 : 0;
      const waveAt = closing ? rig.curtain - 2.4 : idle - (i ? 4.2 : .7);
      const hello = max(0, min(1, waveAt * 2, ((closing ? 2.5 : 3) - waveAt) * 2));
      const bowAt = closing ? (rig.curtain - .4) / 2 : (idle - 7.8) / 1.8;
      const bow = bowAt > 0 && bowAt < 1 ? sin(PI * bowAt) ** 2 : 0;
      // A chase close-up alone never signals a pass. Both react at the
      // crossing, then only the skater who pulled ahead gives a flipper pump.
      const pass = pace && rig.passing && (rig.leader === 0 || rig.leader === 1);
      const drive = pass ? rig.drive : 0;
      const release = pass ? min(1, max(0, (rig.age - .86) / .29)) : 0;
      const surprise = drive * (1 - release);
      const delight = rig.leader === i ? drive * release : 0;
      const cheer = winner ? min(1, max(0, hop * 4 + .5)) : 0;
      const joy = max(bow, delight, cheer, hello * .5);
      const smile = bow > .56 || delight > .64 ||
        (winner && ((rig.age > .46 && rig.age < 2.75) || rig.age % 5 > 4.1));
      const effort = rig.shot === 'chase' || rig.duel ? 1.1 : .83;
      const focus = min(1, strength * effort) * (1 - surprise - delight);
      const rest = !pace && !rig.waiting && !winner && !closing;
      const inhale = sin(t * (rest ? 2.1 : 3.1) + i * 1.8);
      const breath = pace ? .009 * glide + .01 * sin(t * 4.6 + i) : (rest ? .011 : .016) * inhale;
      const lean = rig.bank + (i ? -0.018 : 0.018),
        face = rig.face;
      const bob = winner ? 1.7 * sin(3 * t) : pace * (1.15 - glide * 3.2);
      const transfer = sin(u - .34) * strength;
      pin(base, x, y - jump * 19 * size, rig.focal ? rig.positions[i].depth : i * 12);
      base.rotation.order = 'YXZ';
      base.rotation.y = winner ? 0.04 * sin(t * 3) : face + wave * 0.082 * strength;
      base.scale.setScalar(size);
      body.scale.y = 1 + breath - bend * .075 + jump * .025 + .034 * surprise;
      body.scale.x = 1 - breath * .48 + bend * .04 - .025 * surprise;
      head.position.y = 113 + 1.3 * cos(u + .65) * strength + 67 * breath + 3 * surprise;
      pin(shade, x, y + 1, winner ? 52 : -285);
      shade.quaternion.copy(look);
      const shadow = rig.focal ? size * (rig.focal + 285) / (rig.focal - rig.positions[i].depth) : size;
      shade.scale.set((143 - 46 * jump) * shadow, (23 + 22 * rig.pitch) * shadow, 1);
      if (winner) {
        pin(holder, x, y, -3);
        holder.scale.setScalar(size);
        holder.rotation.y = 0.18 * t;
      }
      ribbon.visible = winner;
      badge.visible = !winner;
      medal.rotation.y = sin(t * 3.7) * 0.2;
      body.position.set(lean * 8 + transfer * 11, bob, 0);
      body.rotation.z = winner ? 0.055 * sin(t * 4.3) : lean + .145 * transfer - energy * .04;
      body.rotation.y = winner ? 0 : -.075 * swing * strength;
      body.rotation.x = winner ? 0 : 0.045 + 0.31 * strength + energy * 0.075 + 0.09 * abs(lean) * strength;
      // Slide the eyes along the curved face so the far one stays seated.
      const glance = (i ? -1 : 1) * (pace || idle ? max(0, sin(t * 1.8 - i * .67)) ** 5 : 0);
      const gaze = 2.2 * glance * (1 - drive) - 2 * surprise;
      const blink = (t + i * 1.51) % 3.72;
      const lid = blink > 3.56 && drive < .1 && !jump ? max(.08, abs(blink - 3.64) / .08) : 1;
      for (const { s, eye, glint, happy, brow, cheek } of eyes) {
        happy.visible = smile;
        eye.visible = !smile;
        eye.position.x = s * 16.6 + gaze;
        eye.position.z = 44.4 - s * gaze * .45;
        eye.scale.x = 1 + .16 * surprise;
        eye.scale.y = lid * (1 - .23 * focus + .25 * surprise - .09 * joy);
        glint.scale.x = glint.scale.y = 2.78 + .85 * surprise + .54 * joy;
        brow.visible = focus > .08;
        brow.rotation.z = s * (.14 + .25 * focus);
        brow.scale.y = 1.8 * focus;
        cheek.scale.set(1 + .28 * joy, 1 + .38 * joy + .22 * surprise, 1 + .2 * joy);
        cheek.position.y = -17 + 2.7 * joy - 1.5 * surprise;
      }
      // A round gasp opens into a wide grin. Keep the bill closed at rest.
      const open = surprise + joy;
      const width = 1 + .24 * joy - .18 * surprise;
      upper.scale.x = 8.55 * width;
      upper.position.y = -15.7 + 1.2 * open;
      lower.scale.x = 7.7 * width;
      lower.position.y = -19 - 5.7 * open;
      lower.rotation.x = .21 * open;
      mouth.visible = open > .12;
      mouth.position.y = -18.8 - 2.1 * open;
      mouth.scale.set(6.9 * width, 2.4 + 2.7 * open, 7.6);
      tongue.visible = joy > .55;
      tongue.position.y = lower.position.y + 1.6;
      tongue.scale.x = 4.1 * joy;
      const turn = (pace ? .11 : .22) * glance * (1 - drive) - .22 * drive;
      head.rotation.y = winner ? rig.yaw + .08 * sin(t * 2.3)
        : -.33 * (face - rig.yaw) + (rest ? 0 : .06 * cos(u * .5)) + turn;
      head.rotation.x = -rig.pitch * .72 - body.rotation.x * .5 - .042 + (rest ? .015 * inhale : .025 * cos(u * 2));
      head.rotation.z = winner ? .095 * sin(t * 3) : -lean * .34 - transfer * .055 - .12 * delight;
      head.rotation.x -= focus * .045 + .12 * surprise;
      body.rotation.x -= .115 * surprise + .08 * delight;
      if (rig.waiting || closing) {
        head.rotation.z += (i ? 1 : -1) * .14*hello;
        head.rotation.x += .16*bow;
        body.rotation.x += .31*bow;
        body.rotation.z += (i ? 1 : -1) * .065*hello;
      }
      for (let [arm, s] of arms) {
        arm.rotation.order = 'ZXY';
        arm.rotation.z =
          s *
            (winner
              ? 0.38 + cheer * (1.88 + 0.45 * sin(t * (s > 0 ? 6.4 : 4.9) + s * 0.45))
              : 0.29 + 0.35 * strength + 0.4 * abs(lean)) +
          0.27 * lean;
        if (!winner) arm.rotation.z += s * (breath * 3 + .46 * surprise + (s < 0 ? 1.31 : .31) * delight);
        if (hello && s === (i ? 1 : -1)) arm.rotation.z += s*hello*(1.82+.34*sin(9*waveAt));
        arm.rotation.x = winner ? -.4 : .28 + strength * (.32 + 1.18 * swing * s);
        if (s < 0) arm.rotation.x *= 1 - delight;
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
    fibres.dispose();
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
