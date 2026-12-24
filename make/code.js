/* make/code.js — 언어 고르기: 같은 게임을 세 언어로. 숫자를 움직이면 코드와 게임이 함께 바뀐다 */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$,
    SRC = window.STAR_SRC;
  const P = { speed: 3, count: 5, basket: 90 },
    ENG = { js: window.StarJS };
  const TAB = [
    ['js', 'javascript', 'JavaScript', 'star.js'],
    ['cpp', 'cplusplus', 'C++', 'star.cpp'],
    ['py', 'python', '파이썬', 'star.py']
  ];
  let tab = 'js',
    run = false,
    mx = 320,
    raf = 0;
  const cv = $('#cv'),
    c = cv.getContext('2d');
  try {
    const b = Uint8Array.from(atob(window.STAR_WASM), (x) => x.charCodeAt(0));
    WebAssembly.instantiate(b, {}).then(
      (r) => {
        ENG.cpp = r.instance.exports;
        code();
      },
      () => {}
    );
  } catch (e) {
    /* 웹어셈블리가 없는 브라우저에서는 자바스크립트로 보여 준다 */
  }
  const eng = () => (tab === 'cpp' && ENG.cpp) || ENG.js;
  const apply = () => ['js', 'cpp'].forEach((k) => ENG[k] && ENG[k].set(P.speed, P.count, P.basket));
  function star(x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const q = i % 2 ? r * 0.45 : r,
        t = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(x + q * Math.cos(t), y + q * Math.sin(t));
    }
    c.closePath();
    c.fill();
  }
  function draw() {
    const e = eng(),
      n = e.getCount(),
      px = e.playerX(),
      b = P.basket;
    const g = c.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, '#16233A');
    g.addColorStop(1, '#3A4F8A');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 360);
    c.fillStyle = '#ffffff55';
    for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 640, (i * 53) % 300, 2, 2);
    c.font = '800 20px Pretendard,system-ui,sans-serif';
    c.textAlign = 'left';
    for (let i = 0; i < n; i++) {
      const x = e.thingX(i),
        y = e.thingY(i);
      if (e.thingKind(i)) {
        c.fillStyle = '#7B8798';
        c.beginPath();
        c.arc(x, y, 14, 0, 7);
        c.fill();
        c.fillStyle = '#5C687A';
        c.beginPath();
        c.arc(x + 4, y + 4, 5, 0, 7);
        c.fill();
      } else {
        c.fillStyle = '#F8DC83';
        star(x, y, 17);
      }
    }
    c.fillStyle = '#7DB4F2';
    c.beginPath();
    c.moveTo(px - b / 2, 322);
    c.lineTo(px + b / 2, 322);
    c.lineTo(px + b / 2 - 12, 352);
    c.lineTo(px - b / 2 + 12, 352);
    c.closePath();
    c.fill();
    c.fillStyle = '#4480C9';
    c.fillRect(px - b / 2 - 4, 316, b + 8, 9);
    c.fillStyle = '#fff';
    c.fillText('별 ' + e.getScore() + '개', 18, 32);
    c.textAlign = 'right';
    c.fillText('하트 ' + e.getLife() + '개', 622, 32);
    if (e.getLife() <= 0) {
      c.fillStyle = '#16233Acc';
      c.fillRect(0, 0, 640, 360);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = '800 34px Pretendard,system-ui,sans-serif';
      c.fillText('별을 ' + e.getScore() + '개 받았어요', 320, 170);
      $('#play').hidden = false;
      $('#play').textContent = '다시 하기';
      run = false;
    }
  }
  let last = 0;
  const loop = (t) => {
    if (!run) return;
    if (t - last > 14) {
      last = t;
      eng().step(mx);
      draw();
    }
    if (run) raf = requestAnimationFrame(loop);
  };
  function go() {
    cancelAnimationFrame(raf);
    apply();
    eng().start((Date.now() % 100000) + 1);
    run = true;
    $('#play').hidden = true;
    raf = requestAnimationFrame(loop);
  }
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width) * 640;
  };
  cv.addEventListener('pointermove', pos);
  cv.addEventListener('pointerdown', pos);
  $('#play').addEventListener('click', go);
  addEventListener('keydown', (e) => {
    if (!run) return;
    if (e.key === 'ArrowLeft') {
      mx = Math.max(0, mx - 45);
      e.preventDefault();
    }
    if (e.key === 'ArrowRight') {
      mx = Math.min(640, mx + 45);
      e.preventDefault();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && run) raf = requestAnimationFrame(loop);
  });
  const NUM = {
    js: [/let speed = [\d.]+/, /let count = \d+/, /let basket = \d+/],
    cpp: [/speed = [\d.]+f/, /count = \d+/, /basket = [\d.]+f/],
    py: [/SPEED = [\d.]+/, /COUNT = \d+/, /BASKET = \d+/]
  };
  function text() {
    const t = TAB.find((x) => x[0] === tab),
      f = (v) => v.toFixed(1);
    let s = SRC[t[3]];
    const v =
      tab === 'cpp'
        ? ['speed = ' + f(P.speed) + 'f', 'count = ' + P.count, 'basket = ' + f(P.basket) + 'f']
        : tab === 'js'
          ? ['let speed = ' + f(P.speed), 'let count = ' + P.count, 'let basket = ' + P.basket]
          : ['SPEED = ' + f(P.speed), 'COUNT = ' + P.count, 'BASKET = ' + P.basket];
    NUM[tab].forEach((r, i) => {
      s = s.replace(r, v[i]);
    });
    return s;
  }
  function code() {
    const t = TAB.find((x) => x[0] === tab),
      s = text();
    let hot = false;
    $('#tabs').innerHTML = TAB.map(
      (x) =>
        '<button type="button" data-t="' +
        x[0] +
        '" aria-pressed="' +
        (x[0] === tab) +
        '">' +
        U.logo(x[1]) +
        x[2] +
        '</button>'
    ).join('');
    $('#src').innerHTML = s
      .split('\n')
      .map((l) => {
        if (/▼/.test(l)) hot = true;
        const h = hot;
        if (/▲/.test(l)) hot = false;
        const e = U.esc(l).replace(/((?:\/\/|# |\/\*).*)$/, '<i>$1</i>');
        return '<span' + (h ? ' class="h"' : '') + '>' + (e || ' ') + '</span>';
      })
      .join('');
    $('#fname').textContent = t[3];
    $('#cpC').dataset.text = encodeURIComponent(s);
    $('#cnote').textContent =
      tab === 'js'
        ? '이 게임은 지금 자바스크립트로 움직이고 있어요.'
        : tab === 'cpp'
          ? ENG.cpp
            ? '이 게임은 지금 진짜 C++로 움직이고 있어요. 1.5KB짜리 웹어셈블리로 바꿔서 크롬에서 열었어요.'
            : '이 브라우저에서는 C++을 열 수 없어서 자바스크립트로 보여 드려요.'
          : '파이썬은 크롬에서 바로 못 열어서 놀이 화면은 자바스크립트예요. 코드를 복사해 내 컴퓨터에서 실행하면 같은 게임이 창으로 열려요.';
  }
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    tab = b.dataset.t;
    code();
    run = false;
    cancelAnimationFrame(raf);
    apply();
    eng().start(7);
    eng().step(320);
    draw();
    $('#play').hidden = false;
    $('#play').textContent = '시작하기';
  });
  const S = [
    ['speed', '떨어지는 빠르기', 1, 8, 0.5],
    ['count', '한꺼번에 떨어지는 개수', 1, 12, 1],
    ['basket', '바구니 너비', 40, 220, 10]
  ];
  $('#sl').innerHTML = S.map(
    (x) =>
      '<label>' +
      x[1] +
      '<b id="v-' +
      x[0] +
      '">' +
      P[x[0]] +
      '</b><input type="range" data-k="' +
      x[0] +
      '" min="' +
      x[2] +
      '" max="' +
      x[3] +
      '" step="' +
      x[4] +
      '" value="' +
      P[x[0]] +
      '"></label>'
  ).join('');
  $('#sl').addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    P[k] = +e.target.value;
    $('#v-' + k).textContent = P[k];
    apply();
    code();
    const h = $('#src');
    h.classList.remove('cfl');
    void h.offsetWidth;
    h.classList.add('cfl');
    if (!run) draw();
  });
  code();
  apply();
  ENG.js.start();
  for (let i = 0; i < 130; i++) ENG.js.step(320);
  draw();
  $('#langs').innerHTML = M.LANG.map(
    (l) =>
      '<li><div class="lh">' +
      U.logo(l[0]) +
      '<b>' +
      l[1] +
      '</b></div><p>' +
      l[2] +
      '</p><p class="nd"><b>준비</b> ' +
      l[3] +
      '</p><div class="tm">' +
      U.bot(l[4]) +
      U.bat(l[5]) +
      '<span>' +
      U.BOTS[l[4]] +
      '부터</span></div>' +
      U.cp(l[6]) +
      '<p class="tried' +
      (l[7] ? ' y' : '') +
      '">' +
      (l[7] ? '우리가 만들어서 실행해 봤어요' : '아직 직접 해 보지는 않았어요') +
      '</p></li>'
  ).join('');
})();
