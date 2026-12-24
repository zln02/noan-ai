/* make/home.js — 첫 화면: 결과 보여 주기, 고르기, 일하는 순서 */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$,
    PLAY = window.NoanPlay;
  /* ---------- 위쪽 큰 화면 ---------- */
  const SHOWS = ['quiz', 'drag', 'slides', 'opening', 'intro'].map((id) => M.ITEMS.find((x) => x.id === id));
  const plain = (x) => x.ask.map((p) => (typeof p === 'string' ? p : p[2][0])).join('');
  const vid = $('#showVid'),
    say = $('#showSay'),
    reel = $('#reel'),
    vbtn = $('#vidBtn'),
    tryNow = $('#tryNow');
  const I = {
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'
  };
  const SAY = {
    quiz: '5학년 과학 태양계 퀴즈쇼 만들어 줘',
    drag: '3학년 분리배출 게임 만들어 줘, 태블릿으로',
    slides: '6학년 과학 광합성 수업 슬라이드 만들어 줘',
    opening: '수업 시작할 때 띄울 화면, 오늘은 분수의 덧셈',
    intro: '1학년 영어 과목 소개 영상, 뉴스처럼'
  };
  let at = 0,
    hold = U.still,
    typing = 0;
  reel.innerHTML = SHOWS.map(
    (s, i) =>
      '<button type="button" data-i="' +
      i +
      '"><img src="make/video/' +
      s.id +
      '.webp" alt="" width="960" height="540">' +
      s.name +
      '</button>'
  ).join('');
  function typeSay(text) {
    clearInterval(typing);
    if (U.still) {
      say.textContent = text;
      return;
    }
    let n = 0;
    say.setAttribute('aria-label', text);
    say.textContent = '';
    typing = setInterval(() => {
      say.textContent = text.slice(0, ++n);
      if (n >= text.length) clearInterval(typing);
    }, 45);
  }
  function show(i, go) {
    at = i;
    const s = SHOWS[i];
    Array.prototype.forEach.call(reel.children, (b, k) => b.setAttribute('aria-pressed', String(k === i)));
    typeSay(SAY[s.id]);
    vid.poster = 'make/video/' + s.id + '.webp';
    vid.src = 'make/video/' + s.id + '.mp4';
    vid.setAttribute('aria-label', s.name + ' 실제 화면');
    tryNow.href = 'make/demo/' + s.id + '.html';
    if (go) {
      const p = vid.play();
      if (p) p.catch(() => {});
    }
  }
  const face = () => {
    vbtn.innerHTML = vid.paused ? I.play : I.pause;
    vbtn.setAttribute('aria-label', vid.paused ? '재생하기' : '잠시 멈추기');
  };
  vid.addEventListener('play', face);
  vid.addEventListener('pause', face);
  vid.addEventListener('ended', () => {
    if (!hold) show((at + 1) % SHOWS.length, true);
  });
  vbtn.addEventListener('click', () => {
    if (vid.paused) {
      hold = false;
      vid.play();
    } else {
      hold = true;
      vid.pause();
    }
  });
  reel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      hold = false;
      show(+b.dataset.i, true);
    }
  });
  show(0, false);
  face();
  if (window.IntersectionObserver)
    new IntersectionObserver(
      (es) => {
        const on = es[es.length - 1].isIntersecting;
        if (on && !hold && vid.paused) {
          const p = vid.play();
          if (p) p.catch(() => {});
        } else if (!on && !vid.paused) vid.pause();
      },
      { threshold: 0.4 }
    ).observe(vid);

  /* ---------- 무엇을 만들까요 ---------- */
  const CATS = [
    ['all', '모두'],
    ['game', '게임'],
    ['tool', '교실 도구'],
    ['show', '발표와 영상'],
    ['event', '학교 행사']
  ];
  const cats = $('#cats'),
    list = $('#things');
  const card = (x) =>
    '<a class="th" href="recipe.html#' +
    x.id +
    '"><span class="tv">' +
    U.vid(x.id) +
    '</span><b>' +
    x.name +
    '</b><span class="tl">' +
    x.line +
    '</span>' +
    (x.cat === 'event'
      ? '<span class="tm ready">만들어 둔 것을 바로 써요</span>'
      : '<span class="tm">' + U.bot(x.bot) + U.bat(M.TASKS[x.task][1]) + '</span>') +
    '</a>';
  function draw(c) {
    Array.prototype.forEach.call(cats.children, (b) => b.setAttribute('aria-pressed', String(b.dataset.c === c)));
    const L = M.ITEMS.concat(M.EVENTS).filter((x) => c === 'all' || x.cat === c);
    list.innerHTML = L.map(card).join('');
    U.watch(list);
  }
  cats.innerHTML = CATS.map(
    (c) =>
      '<button type="button" data-c="' +
      c[0] +
      '">' +
      c[1] +
      '<small>' +
      (c[0] === 'all' ? M.ALL.length : M.ALL.filter((x) => x.cat === c[0]).length) +
      '</small></button>'
  ).join('');
  cats.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) draw(b.dataset.c);
  });
  draw('all');
  $('#kb1').innerHTML = U.bot(1) + '<span>작은 로봇도 만들 수 있어요</span>';
  $('#kb2').innerHTML = U.bot(2) + '<span>보통 로봇부터 맡겨요</span>';
  $('#kb3').innerHTML = U.bat(2) + '<span>칸이 많을수록 사용량을 많이 써요</span>';

  /* ---------- 학교 선거 ---------- */
  U.watch($('#vote'));
  $('#pb').innerHTML = U.bot(1);

  /* ---------- 하네스 다섯 부분 ---------- */
  const PARTS = [
    ['#7fb2ef', '안내서', '부탁을 듣고 무엇을 만들지, 무엇을 물어볼지 정해요.', 'skills/teacher-studio/SKILL.md'],
    ['#b9a8ec', '틀', '미리 만들어 시험한 게임이에요. AI는 문제와 글만 채워요.', 'skills/teacher-game'],
    ['#f2cf5b', '규칙', '글자는 크게, 말은 쉽게, 모르는 것은 지어내지 않게 해요.', 'shared/content/CONTENT-RULES.md'],
    ['#86cf93', '검사', '글자가 겹치는지, 학생 이름을 적는 칸이 있는지 찾아내요.', 'skills/teacher-game/scripts'],
    ['#f39f8e', '기록', '시험한 결과를 적어 두고 다음에 더 잘 만들어요.', 'docs/research']
  ];
  $('#parts').innerHTML = PARTS.map(
    (p) =>
      '<li style="--c:' +
      p[0] +
      '"><b>' +
      p[1] +
      '</b><span>' +
      p[2] +
      '</span><a href="' +
      M.REPO +
      '/' +
      (/\.md$/.test(p[3]) ? 'blob' : 'tree') +
      '/main/' +
      p[3] +
      '" target="_blank" rel="noopener">실제 파일 보기</a></li>'
  ).join('');

  /* ---------- 일하는 순서 ---------- */
  const flow = $('#flow'),
    fs = Array.prototype.slice.call(flow.querySelectorAll('.fs'));
  flow.insertAdjacentHTML('beforeend', PLAY.bar(['먼저 물어봐요', '틀을 골라요', '내용을 채워요', '검사해요']));
  if (!PLAY.still) {
    const L = 3200,
      EASE = 'cubic-bezier(.2,.8,.3,1)',
      UP = [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' }
      ];
    PLAY.Player(flow, [0, L, 2 * L, 3 * L], 4 * L, (add) => {
      fs.forEach((f, i) => {
        if (i) add(f, [{ opacity: 0.35 }, { opacity: 1 }], i * L - 150, 300);
        Array.prototype.forEach.call(i ? f.children : f.querySelectorAll('.me,.ai,.opt>*'), (c, k) =>
          add(c, UP, i * L + 100 + k * (i ? 420 : 560), 420, EASE)
        );
      });
      add(
        fs[0].querySelector('.opt b'),
        [{ boxShadow: '0 0 0 0 #1568D2' }, { boxShadow: '0 0 0 2.5px #1568D2' }],
        2500,
        200
      );
      add(fs[1].children[0], [{ boxShadow: '0 0 0 0 #1568D2' }, { boxShadow: '0 0 0 3px #1568D2' }], L + 1900, 250);
    });
    const bs = flow.querySelectorAll('.pl-steps button');
    const now = () => {
      Array.prototype.forEach.call(bs, (b, i) => fs[i].classList.toggle('now', b.hasAttribute('aria-current')));
    };
    new MutationObserver(now).observe(flow.querySelector('.pl-steps'), {
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-current']
    });
    now();
  }
})();
