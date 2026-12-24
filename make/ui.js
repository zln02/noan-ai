/* make/ui.js — 만들기 네 쪽이 함께 쓰는 부품: 로봇, 배터리, 영상, 복사, 화면 따라 하기. 저장하는 개인정보는 없다. */
(function () {
  'use strict';
  const M = window.NoanMake;
  const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  /* 로봇: 1 작은, 2 보통, 3 큰. 회사 로고가 아니라 모델 크기를 나타내는 우리 그림 */
  const RC = [
    0,
    ['#F6CF55', '#D9A92B', '#FFF1BF'],
    ['#7DB4F2', '#4480C9', '#D8E9FD'],
    ['#A893EA', '#7359C4', '#E6DEFC']
  ];
  function bot(n, cls) {
    const [a, b, c] = RC[n];
    return (
      '<svg class="bot b' +
      n +
      (cls ? ' ' + cls : '') +
      '" viewBox="0 0 120 132" aria-hidden="true">' +
      '<ellipse cx="60" cy="126" rx="34" ry="5" fill="#16233a1f"/><g class="bd">' +
      (n === 3
        ? '<path d="M38 18V8M82 18V8" stroke="' +
          b +
          '" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="7" r="6" fill="#F39F8E"/><circle cx="82" cy="7" r="6" fill="#F39F8E"/>'
        : '<path d="M60 20V9" stroke="' +
          b +
          '" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="8" r="6.500" fill="#F39F8E"/>') +
      '<rect x="' +
      (n === 1 ? 22 : 14) +
      '" y="18" width="' +
      (n === 1 ? 76 : 92) +
      '" height="58" rx="22" fill="' +
      a +
      '"/><path d="M' +
      (n === 1 ? 22 : 14) +
      ' 56q46 14 ' +
      (n === 1 ? 76 : 92) +
      ' 0v0a22 20 0 0 1-22 20H' +
      (n === 1 ? 44 : 36) +
      'a22 20 0 0 1-22-20z" fill="' +
      b +
      '" opacity=".35"/>' +
      '<rect x="' +
      (n === 1 ? 32 : 25) +
      '" y="29" width="' +
      (n === 1 ? 56 : 70) +
      '" height="35" rx="15" fill="#16233A"/>' +
      '<g class="ey" fill="#fff"><rect x="' +
      (n === 1 ? 44 : 41) +
      '" y="38" width="8" height="13" rx="4"/><rect x="' +
      (n === 1 ? 68 : 71) +
      '" y="38" width="8" height="13" rx="4"/></g><path d="M55 55q5 4.500 10 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path class="ar" d="M' +
      (n === 1 ? 36 : 28) +
      ' 90q-13 3-13 17" stroke="' +
      b +
      '" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M' +
      (n === 1 ? 84 : 92) +
      ' 90q13 3 13 17" stroke="' +
      b +
      '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<rect x="' +
      (n === 1 ? 36 : 28) +
      '" y="80" width="' +
      (n === 1 ? 48 : 64) +
      '" height="40" rx="16" fill="' +
      a +
      '"/><rect x="' +
      (n === 1 ? 46 : 42) +
      '" y="89" width="' +
      (n === 1 ? 28 : 36) +
      '" height="19" rx="7" fill="' +
      c +
      '"/>' +
      (n === 1
        ? '<circle cx="60" cy="98.500" r="4.500" fill="' + b + '"/>'
        : n === 2
          ? '<path d="M50 101l6-7 5 5 9-10" stroke="' +
            b +
            '" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
          : '<path d="M60 90.500l2.600 5.300 5.800.8-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.200-4.100 5.800-.8z" fill="' +
            b +
            '"/>') +
      '</g></svg>'
    );
  }
  const BOTS = ['', '작은 로봇', '보통 로봇', '큰 로봇'];
  const bat = (n) =>
    '<span class="bat" role="img" aria-label="배터리 다섯 칸 가운데 ' +
    n +
    '칸">' +
    [1, 2, 3, 4, 5].map((i) => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') +
    '</span>';

  /* 영상: 보일 때만 재생한다 */
  const vid = (x) =>
    /^e-(quizshow|dokdo)$/.test(x)
      ? '<img src="make/video/' + x + '.webp" alt="" width="960" height="540" loading="lazy">'
      : '<video muted loop playsinline preload="none" poster="make/video/' +
        x +
        '.webp" data-v="make/video/' +
        x +
        '.mp4" width="960" height="540" aria-hidden="true"></video>';
  const seen =
    window.IntersectionObserver && !still
      ? new IntersectionObserver(
          (es) =>
            es.forEach((e) => {
              const v = e.target;
              if (e.isIntersecting) {
                if (!v.src) v.src = v.dataset.v;
                const p = v.play();
                if (p) p.catch(() => {});
              } else if (!v.paused) v.pause();
            }),
          { threshold: 0.55 }
        )
      : null;
  const watch = (root) => {
    if (seen) Array.prototype.forEach.call(root.querySelectorAll('video[data-v]'), (v) => seen.observe(v));
  };

  function copy(text, btn) {
    const was = btn.dataset.was || btn.textContent;
    btn.dataset.was = was;
    const ok = () => {
      btn.textContent = '복사했어요';
      btn.classList.add('is-done');
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.textContent = was;
        btn.classList.remove('is-done');
      }, 2200);
    };
    const hand = () => {
      const t = document.createElement('textarea');
      t.value = text;
      t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t);
      t.select();
      let d = false;
      try {
        d = document.execCommand('copy');
      } catch (x) {
        d = false;
      }
      t.remove();
      if (d) ok();
      else if (window.NoanApp) window.NoanApp.toast('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, hand);
    else hand();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-text]');
    if (b) copy(decodeURIComponent(b.dataset.text), b);
  });
  const cp = (t, label) =>
    '<div class="cp"><code>' +
    esc(t) +
    '</code><button type="button" data-text="' +
    encodeURIComponent(t) +
    '">' +
    (label || '복사') +
    '</button></div>';

  /* 화면 따라 하기: 단순하게 그린 창에서 누를 곳을 손가락이 짚는다.
   글자 끝의 * 는 누를 곳. 창 = [주소나 이름, 왼쪽 칸들, 오른쪽 그림] */
  const HAND =
    '<span class="tp" aria-hidden="true"><i></i><svg viewBox="0 0 24 24"><path d="M5 2.500l14.500 9.200-6.600 1.300 3.700 7-3 1.500-3.600-7L5 19z" fill="#16233A" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg></span>';
  const hot = (t) => (/\*$/.test(t) ? ' class="hot"' : ''),
    cut = (t) => t.replace(/\*$/, '');
  const LOGO = {
    claude: 'claude',
    chatgpt: 'openai',
    codex: 'codex',
    'google antigravity': 'antigravity',
    클래스룸: 'googleclassroom',
    메신저: 'kakaotalk',
    퀴즈쇼: 'googlechrome',
    'claude code': 'claude'
  };
  const win = (w) =>
    '<div class="wn"><div class="wt"><span></span><b' +
    hot(w[0]) +
    '>' +
    (LOGO[cut(w[0]).split('.')[0].toLowerCase()]
      ? '<img class="lg" src="' +
        (/\/(terms|training|studio)\//.test(location.pathname) ? '../' : '') +
        'assets/logos/' +
        LOGO[cut(w[0]).split('.')[0].toLowerCase()] +
        '.svg" alt="" width="20" height="20">'
      : '') +
    cut(w[0]) +
    '</b></div><div class="wb' +
    (w[1] ? '' : ' solo') +
    '">' +
    (w[1]
      ? '<div class="ws">' + w[1].map((t) => '<span' + hot(t) + '>' + cut(t) + '</span>').join('') + '</div>'
      : '') +
    '<div class="wm">' +
    w[2] +
    '</div></div></div>';
  function point(stage) {
    const h = stage.querySelector('.hot'),
      tp = stage.querySelector('.tp');
    if (!h || !tp) {
      if (tp) tp.hidden = true;
      return;
    }
    const s = stage.getBoundingClientRect(),
      r = h.getBoundingClientRect();
    tp.style.left = Math.min(r.left - s.left + Math.min(r.width * 0.7, r.width - 12), s.width - 34) + 'px';
    tp.style.top = Math.min(r.top - s.top + r.height * 0.6, s.height - 30) + 'px';
  }
  addEventListener('resize', () => Array.prototype.forEach.call(document.querySelectorAll('.stage2'), point));
  /* 한 화면에 한 단계: 단계 = [할 일, 왜, 창, 덧붙임, (고르면) 왜 제목] */
  /* 단계를 옮길 때마다 기록을 남겨, 브라우저의 뒤로 가기가 이전 단계로 가게 한다 */
  const wizards = {};
  addEventListener('popstate', (e) => {
    const mark = e.state && e.state.wizard;
    if (mark && wizards[mark.id]) wizards[mark.id](mark.n);
  });
  const remember = (id, n, first) => {
    try {
      history[first ? 'replaceState' : 'pushState']({ wizard: { id, n } }, '');
    } catch (e) {
      /* 기록을 못 남겨도 단계는 그대로 움직인다 */
    }
  };
  function wizard(root, steps, end) {
    let n = 0;
    root.innerHTML =
      '<div class="dots"></div><div class="wz"><div><div class="stage2" aria-hidden="true"></div></div><div class="pnl"></div></div>';
    const [dots, stage, pnl] = ['.dots', '.stage2', '.pnl'].map((s) => $(s, root)),
      L = steps.length;
    function step(focus) {
      const s = steps[n];
      stage.innerHTML = win(s[2]) + HAND;
      requestAnimationFrame(() => point(stage));
      pnl.innerHTML =
        '<p class="no">' +
        L +
        '단계 가운데 ' +
        (n + 1) +
        '번째</p><h3 class="wh" tabindex="-1">' +
        s[0] +
        '</h3><div class="why"><b>' +
        (s[4] || '왜 하나요?') +
        '</b><p>' +
        s[1] +
        '</p></div>' +
        s[3] +
        '<div class="mv"><button type="button" class="go2" data-go="-1"' +
        (n ? '' : ' disabled') +
        '>이전</button>' +
        (n < L - 1 ? '<button type="button" class="go" data-go="1">다음</button>' : end || '') +
        '</div>';
      dots.innerHTML = steps
        .map(
          (q, i) =>
            '<button type="button" data-n="' +
            i +
            '" aria-label="' +
            (i + 1) +
            '번째 ' +
            q[0] +
            '"' +
            (i === n ? ' aria-current="step"' : i < n ? ' class="done"' : '') +
            '></button>'
        )
        .join('');
      if (focus) $('.wh', pnl).focus({ preventScroll: true });
    }
    root.onclick = (e) => {
      const b = e.target.closest('[data-go],[data-n]');
      if (!b || b.disabled) return;
      const to = b.dataset.n ? +b.dataset.n : n + +b.dataset.go;
      if (to === n) return;
      const now = history.state && history.state.wizard;
      if (!now || now.id !== root.id || now.n !== n) remember(root.id, n, true);
      n = to;
      remember(root.id, n);
      step(true);
    };
    wizards[root.id] = (to) => {
      n = Math.max(0, Math.min(to, L - 1));
      step(true);
    };
    step();
    return { refresh: () => step() };
  }
  /* 뒤로 가기: 만드는 법을 보다가 왔으면 그 쪽으로, 아니면 고르는 곳으로 */
  const ARW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const back = (href) => '<a class="bk2" href="' + href + '">' + ARW + '뒤로 가기</a>';
  const last = () => {
    try {
      const v = sessionStorage.getItem('noan-recipe');
      return v && M.ALL.some((x) => x.id === v) ? 'recipe.html#' + v : 'index.html#things-h';
    } catch (e) {
      return 'index.html#things-h';
    }
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), (e) => {
    e.innerHTML = back(last());
  });
  /* 로고: 공개 아이콘 모음(simple-icons CC0, lobe-icons MIT)의 파일을 그대로 쓴다. 상표는 각 회사 것이다 */
  const BASE = /\/(terms|training|studio)\//.test(location.pathname) ? '../' : '';
  const logo = (n, alt) =>
    '<img class="lg" src="' + BASE + 'assets/logos/' + n + '.svg" alt="' + (alt || '') + '" width="28" height="28">';
  /* 장면 사진(3D로 만들어 찍은 것)의 화면 자리에 실제 영상을 얹는다: [왼쪽, 위, 너비, 높이] % */
  const SC = {
    classroom: [32.646, 29.497, 34.694, 34.69, '교실 앞 큰 화면'],
    gym: [23.303, 17.693, 53.7, 53.6, '체육관 무대의 큰 화면'],
    tablet: [27.385, 23.499, 45.23, 45.246, '책상 위 태블릿'],
    laptop: [27.682, 19.409, 44.636, 44.622, '책상 위 노트북']
  };
  const scene = (n, v, inner) => {
    const s = SC[n];
    return (
      '<div class="sc"><img src="' +
      BASE +
      'assets/scene/' +
      n +
      '.webp" alt="' +
      s[4] +
      '" width="1600" height="900"><div class="sv" style="left:' +
      s[0] +
      '%;top:' +
      s[1] +
      '%;width:' +
      s[2] +
      '%;height:' +
      s[3] +
      '%">' +
      (inner || vid(v)) +
      '</div></div>'
    );
  };
  /* 처음이면 준비 문장을 앞에 붙인다 */
  const ready = (v) => {
    try {
      if (v !== undefined) localStorage.setItem('noan-ready', v ? '1' : '');
      return localStorage.getItem('noan-ready') === '1';
    } catch (e) {
      return false;
    }
  };
  const full = (t, first) => (first ? M.FIRST + M.ALSO + t : t);
  /* 예전에 와 본 기기는 저장해 둔 옛 메뉴가 한 번 나온다. 새 파일이 준비되면 한 번만 다시 연다. */
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    let once = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!once && !$('.g-nav a[href$="sites.html"]')) {
        once = true;
        location.reload();
      }
    });
  }
  window.NoanUI = {
    logo,
    scene,
    ready,
    full,
    wizard,
    back,
    $,
    esc,
    still,
    bot,
    BOTS,
    bat,
    vid,
    watch,
    copy,
    cp,
    win,
    HAND,
    point
  };
})();
