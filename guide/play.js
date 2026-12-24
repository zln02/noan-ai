/* guide/play.js — 안내서 안의 움직이는 그림 두 가지.
   1) 결과 그림: 넣고 → 만들고 → 확인하는 과정을 차례로 보여 준다.
   2) 화면 그림: 누를 곳으로 다가가며 순서대로 짚어 준다.
   글은 아래 DEMO 표에서 고친다. 모양은 guide/play.css. 영상 파일 없이 글자와 도형으로 그려서 가볍다.
   「동작 줄이기」를 켠 기기, 인쇄, 예전 브라우저에서는 완성된 그림이 그대로 보인다. */
(function () {
  'use strict';
  const PV = window.NoanPreview;
  const still =
    !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    !Element.prototype.animate ||
    !window.IntersectionObserver;
  const EASE = 'cubic-bezier(.2,.8,.3,1)';
  const ICON = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
    again:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.700 5" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path d="M12.500 1.500v7L8 5z"/></svg>'
  };
  const HAND =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.500l14.500 9.200-6.600 1.300 3.700 7-3 1.500-3.600-7L5 19z" fill="#16233A" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>';

  /* ---------- 넣는 장면 ---------- */
  const typed = (s) =>
    Array.from(s)
      .map((c) => '<span class="ch">' + c + '</span>')
      .join('');
  const file = (n) =>
    '<span class="pl-file"><svg viewBox="0 0 20 24"><path d="M2 1h11l5 5v17H2z" fill="#fff" stroke="#667080" stroke-width="1.500"/><path d="M5.500 11h9M5.500 15h9M5.500 19h5" stroke="#aab1bb" stroke-width="1.600"/></svg>' +
    n +
    '</span>';
  const ask = (text, files, name) =>
    '<div class="pl-box">' +
    (files ? '<div class="pl-files">' + files.map(file).join('') + '</div>' : '') +
    '<p>' +
    typed(text) +
    '</p><span class="pl-send' +
    (name
      ? ' word">' + name
      : '"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="#fff" stroke-width="2.600"/></svg>') +
    '</span></div>';
  const tpl = (c, d, t) =>
    '<span class="pl-tpl" style="background:' + c + ';color:' + d + '"><b>' + t + '</b><i></i><i></i></span>';
  const pencil =
    '<svg viewBox="0 0 60 60"><path d="M12 40L38 14l9 9-26 26-12 3z" fill="#f0b429"/><path d="M38 14l5-5 9 9-5 5z" fill="#d9617a"/><path d="M12 40l9 9-12 3z" fill="#f3dcb5"/></svg>';
  const eraser =
    '<svg viewBox="0 0 60 60"><path d="M8 36l22-22 20 12-22 22z" fill="#f4f1ea"/><path d="M22 22l8-8 20 12-8 8z" fill="#2f6fc0"/><path d="M8 36l20 12v6L8 42z" fill="#cfc9bd"/></svg>';
  const sheet = (id) => PV.items[id][3];

  /* 발표자료와 지도안은 사진 대신 움직일 수 있는 모양으로 다시 그린다 */
  const slidesArt =
    '<div class="pl-deck"><div class="pl-sl"><b>태양계 여덟 행성</b><span>중학교 과학</span><svg viewBox="0 0 160 44"><circle cx="16" cy="22" r="20" fill="#f7a823"/><circle cx="56" cy="22" r="5" fill="#e3b778"/><circle cx="80" cy="22" r="6" fill="#4c8fdc"/><circle cx="112" cy="22" r="13" fill="#dcae82"/><circle cx="145" cy="22" r="9" fill="#e9cf96"/></svg></div><div class="pl-sl"><b>가장 큰 행성은 목성</b><span>한 장에 한 가지만</span><svg viewBox="0 0 160 44"><circle cx="46" cy="22" r="21" fill="#dcae82"/><path d="M26 17h40M26 28h40" stroke="#b9835a" stroke-width="3"/><circle cx="104" cy="22" r="4" fill="#4c8fdc"/></svg></div><div class="pl-sl"><b>지구가 목성만큼 크다면?</b><span>학생에게 던질 질문</span></div></div>';
  const lessonArt =
    '<div class="sh"><b>일차함수 지도안</b><div class="tb" style="grid-template-columns:.8fr 2fr .8fr"><i class="h">단계</i><i class="h">활동</i><i class="h">시간</i><i>도입</i><i>지난 시간 떠올리기</i><i>5분</i><i>활동</i><i>그래프 그리고 비교</i><i>30분</i><i>정리</i><i>형성평가 두 문제</i><i>10분</i></div></div>';
  const printArt =
    '<svg class="art" viewBox="0 0 400 300"><path class="sd" d="M52 262l98-16 100 16 98-16v14l-98 17-100-17-98 17z" fill="#0002"/>' +
    '<g class="mid"><path d="M150 30l100 16v216l-100-16z" fill="#fff"/><text class="new" x="164" y="52" font-size="17" fill="#22262c" transform="skewY(9) translate(0 -9)">행사 소개</text><path d="M164 78l70 11v62l-70-11z" fill="#e2684a"/><path d="M164 160l70 11M164 176l70 11M164 192l48 8" stroke="#aab1bb" stroke-width="5"/></g>' +
    '<g class="lf"><path d="M52 46l98-16v216l-98 16z" fill="#1f5d8c"/><text class="old" x="64" y="104" font-size="17" fill="#fff" transform="skewY(-9) translate(0 12)">제목 쓰기</text><g class="new"><text x="67" y="96" font-size="25" fill="#fff" transform="skewY(-9) translate(0 12)">학교</text><text x="67" y="128" font-size="25" fill="#fff" transform="skewY(-9) translate(0 12)">축제</text></g><path d="M66 206l30-46 22 26 16-20v50l-68 11z" fill="#f5b942"/></g>' +
    '<g class="rt"><path d="M250 46l98-16v216l-98 16z" fill="#f4f1ea"/><text class="new" x="264" y="106" font-size="17" fill="#22262c" transform="skewY(-9) translate(0 14)">참여 방법</text><path d="M264 100l68-11M264 118l68-11M264 136l50-8" stroke="#aab1bb" stroke-width="5"/><path d="M264 168l42-7v42l-42 7z" fill="#22262c"/></g></svg>';

  /* ---------- 안내서마다 다른 내용 ----------
   in: 넣는 장면, t: 단추 세 개의 글, at: 마지막에 짚을 곳(결과 그림 안의 선택자, 순서), tip: 짚으면서 보여 줄 말 */
  const T = ['넣어요', '초안이 나와요', '확인해요'];
  const DEMO = {
    letter: {
      in: ask('도서관 체험 주간, 11월 18일 3~4교시, 1학년, 회신은 11일까지'),
      t: ['정해진 것 적기', '통신문 초안', '날짜 맞춰 보기'],
      at: ['dd', 0],
      tip: '원본 계획과 같은지 봐요'
    },
    review: {
      in: ask('오타랑 어색한 문장, 빠진 정보 찾아줘', ['체험 안내문']),
      t: ['문서 올리기', '고칠 곳 표시', '원문 보고 고치기'],
      at: ['p', 0],
      tip: '날짜와 요일을 달력으로 확인'
    },
    official: {
      in: ask('할 일, 기한, 담당, 서식을 쪽수와 함께 뽑아 주세요', ['공문 PDF']),
      t: ['공문 올리기', '할 일만 뽑기', '원문 쪽수 보기'],
      at: ['.tb i', 5],
      tip: '2쪽을 열어 기한 확인'
    },
    plan: {
      in: ask('붙임 공문을 근거로 계획서 초안을 써 주세요', ['근거 공문']),
      t: ['공문 올리기', '뼈대 잡기', '빈칸 채우기'],
      at: ['p', 3],
      tip: '예산은 직접 채워요'
    },
    minutes: {
      in:
        '<div class="pl-rec"><div class="pl-wave">' +
        [30, 62, 44, 88, 56, 100, 70, 38, 82, 52, 94, 46, 66, 34, 76, 50]
          .map((h) => '<i style="height:' + h + '%"></i>')
          .join('') +
        '</div><p class="say">두 모둠으로 나눠서 참여할까요?</p><p class="say r">좋아요. 활동지는 13일까지 만들게요.</p></div>',
      t: ['동의받고 녹음', '세 가지로 정리', '기한 맞춰 보기'],
      at: ['.tb i', 7, 2],
      tip: '실제 회의와 같은지 봐요'
    },
    print: {
      in:
        '<div class="pl-grid">' +
        tpl('#f7d154', '#16233A', '봄 소풍') +
        tpl('#1f5d8c', '#fff', '리플릿') +
        tpl('#e2684a', '#fff', '음악회') +
        tpl('#dfe7d3', '#24402a', '안내') +
        tpl('#f4f1ea', '#22262c', '모집') +
        tpl('#7a4e8a', '#fff', '전시') +
        '</div>',
      hit: 1,
      art: printArt,
      t: ['템플릿 고르기', '글자만 바꾸기', '인쇄 맡기기'],
      at: ['.lf .new', 0],
      tip: '글자 확인하고 PDF로 저장'
    },
    slides: {
      in: ask('중학교 과학, 태양계 행성, 6장, 한 장에 한 가지만'),
      art: slidesArt,
      t: ['주제 적기', '발표자료 초안', '수치 확인하기'],
      at: ['.pl-sl:nth-child(2) b', 0],
      tip: '교과서와 맞는지 봐요'
    },
    survey: {
      in: ask('행사가 도움이 되었나요?', 0, '등록'),
      t: ['문항 넣기', '설문 만들기', '미리 답해 보기'],
      at: ['p', 1],
      tip: '미리보기로 한번 눌러 봐요'
    },
    notice: {
      in: ask('이 통신문을 알림앱용과 홈페이지용으로 바꿔 주세요', ['가정통신문']),
      t: ['통신문 붙이기', '두 길이로 줄이기', '빠진 것 보기'],
      at: ['.bb', 1],
      tip: '날짜와 준비물이 남았나요?'
    },
    consent: {
      in: ask('개인정보 활용 동의서 양식을 부탁드립니다', ['장학사에게 요청']),
      t: ['양식 받기', '보호자 동의', 'PDF로 첨부'],
      at: ['p', 0],
      tip: '서명받은 뒤 PDF로 첨부'
    },
    character: {
      in: ask('밝고 친근한 배꽃 캐릭터, 단순한 선, 배경 없음'),
      t: ['특징 적기', '시안 받기', '투표로 정하기'],
      at: ['.w2', 0],
      tip: '투표로 하나를 정해요'
    },
    solar: {
      in: ask('태양계 행성 크기 비교, 이름은 한글로, 배경은 단순하게'),
      t: ['그림 설명 적기', '행성 그리기', '교과서와 비교'],
      at: ['text', 0],
      tip: '순서와 크기를 교과서로 확인'
    },
    worksheet: {
      in: ask('일차함수 형성평가, 쉬움 2 보통 2 어려움 1, 4지선다'),
      t: ['학년·난이도 적기', '문항 만들기', '직접 풀어 보기'],
      at: ['p', 2],
      tip: '답을 직접 풀어 확인해요'
    },
    quiz: {
      in: ask('얼음이 녹는 현상은? 정답은 융해', 0, '등록'),
      t: ['문항 넣기', '학생이 고르기', '함께 답 보기'],
      at: ['.w1', 0],
      tip: '많이 틀린 문항은 다시 설명해요'
    },
    teachable: {
      in:
        '<div class="pl-shots"><div><b>연필</b><p>' +
        pencil.repeat(6) +
        '</p></div><div><b>지우개</b><p>' +
        eraser.repeat(6) +
        '</p></div></div>',
      t: ['사진 모으기', 'AI가 맞히기', '왜 그런지 묻기'],
      at: ['.bar i', 0, 2],
      tip: '왜 연필이라고 했을까요?'
    },
    regread: {
      in: ask('「기록 점검」 부분만 근거 쪽수와 함께 뽑아 주세요', ['지침 PDF']),
      t: ['지침 올리기', '내 항목만 뽑기', '쪽수 열어 보기'],
      at: ['.tb u', 0],
      tip: '24쪽을 열어 확인'
    },
    manyfiles: {
      in: ask('질문마다 답과 근거 쪽수를 알려 주세요', ['모집 요강', '안내 자료', '일정표']),
      t: ['파일 모두 올리기', '파일별 근거 찾기', '다른 곳 확인'],
      at: ['.tb u', 0],
      tip: '두 파일을 열어 맞춰 봐요'
    },
    directive: {
      in: ask('안내문 확인 1일, 활동지 인쇄 3일, 도서관 자리, 회신'),
      t: ['메모 넣기', '체크리스트로', '담당 확인하기'],
      at: ['.ck i', 1],
      tip: '실제 담당과 기한을 확인'
    },
    'event-plan': {
      in: ask('13시 30분 시작, 도서관, 모둠 활동, 15시 정리'),
      t: ['행사 메모 넣기', '운영표 만들기', '겹친 시간 찾기'],
      at: ['.tb i', 6, 3],
      tip: '시간과 담당이 겹치지 않나요?'
    },
    'lesson-plan': {
      in: ask('중2 수학 일차함수, 45분, 도입 활동 정리를 표로'),
      art: lessonArt,
      t: ['성취기준 넣기', '흐름표 만들기', '시간 더해 보기'],
      at: ['.tb i', 5, 7],
      tip: '더하면 45분이 맞아요'
    },
    rubric: {
      in: ask('발표 평가, 내용 전달 협력을 관찰할 행동으로'),
      t: ['평가 요소 넣기', '기준표 만들기', '행동인지 보기'],
      at: ['.tb i', 4],
      tip: '눈으로 볼 수 있는 행동인가요?'
    },
    'parent-faq': {
      in: ask('이 안내문으로 학부모 질문과 답을 만들어 주세요', ['확정 안내문']),
      t: ['안내문 넣기', '질문과 답', '원문에서 찾기'],
      at: ['p', 3],
      tip: '날짜가 안내문과 같은지 봐요'
    },
    handover: {
      in: ask('독서 행사 순서, 파일 위치, 해마다 할 일 메모'),
      t: ['메모 넣기', '한 쪽으로 정리', '기록과 비교'],
      at: ['dd', 0],
      tip: '비밀번호는 적지 않아요'
    }
  };

  function resultHtml(id) {
    const d = DEMO[id],
      w = PV.items[id];
    if (!w) return '';
    if (!d) return PV.html(id);
    return (
      '<div class="play" data-play="' +
      id +
      '"><div class="pv pl-stage k' +
      w[0] +
      '" aria-hidden="true"><div class="pl-r">' +
      (d.art || w[3]) +
      '<span class="pl-ring"></span></div><div class="pl-in">' +
      d.in +
      (d.hit != null ? '<span class="pl-hand">' + HAND + '</span>' : '') +
      '</div><span class="pl-tip">' +
      d.tip +
      '</span></div>' +
      barHtml(d.t || T) +
      '</div>'
    );
  }
  function barHtml(names) {
    return (
      '<div class="pl-bar"><button type="button" class="pl-toggle" aria-label="잠시 멈추기">' +
      ICON.pause +
      '</button><div class="pl-steps">' +
      names.map((n) => '<button type="button"><i></i><span>' + n + '</span></button>').join('') +
      '</div></div>'
    );
  }

  /* ---------- 재생기: 모든 움직임을 한 시간표에 올려 멈추고, 다시 보고, 건너뛴다 ---------- */
  function Player(root, starts, total, make) {
    const all = [],
      btn = root.querySelector('.pl-toggle'),
      steps = Array.prototype.slice.call(root.querySelectorAll('.pl-steps button'));
    let state = 'idle',
      byHand = false,
      timer = 0;
    const add = (el, frames, delay, dur, easing, fill) => {
      if (el) {
        const a = el.animate(frames, { delay: delay, duration: dur, fill: fill || 'both', easing: easing || EASE });
        a.pause();
        all.push(a);
      }
    };
    root.classList.add('is-live');
    make(add);
    steps.forEach((b, i) =>
      add(
        b.firstChild,
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        starts[i],
        (starts[i + 1] || total) - starts[i],
        'linear'
      )
    );
    const clock = root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: total, fill: 'both' });
    clock.pause();
    all.push(clock);
    function mark() {
      const now = clock.currentTime || 0;
      let k = 0;
      starts.forEach((s, i) => {
        if (now >= s - 1) k = i;
      });
      steps.forEach((b, i) => {
        if (i === k) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
    }
    function show(s) {
      state = s;
      clearInterval(timer);
      if (s === 'play')
        timer = setInterval(() => {
          if (!root.isConnected) {
            stop();
            return;
          }
          mark();
        }, 150);
      btn.innerHTML = s === 'play' ? ICON.pause : s === 'end' ? ICON.again : ICON.play;
      btn.setAttribute('aria-label', s === 'play' ? '잠시 멈추기' : s === 'end' ? '다시 보기' : '이어서 보기');
      mark();
    }
    const seek = (ms) =>
      all.forEach((a) => {
        a.currentTime = ms;
      });
    const play = () => {
      all.forEach((a) => {
        if ((a.currentTime || 0) < a.effect.getComputedTiming().endTime) a.play();
      });
      show('play');
    };
    const pause = () => {
      all.forEach((a) => {
        if (a.playState === 'running') a.pause();
      });
      show('pause');
    };
    const stop = () => {
      clearInterval(timer);
      all.forEach((a) => a.cancel());
    };
    clock.onfinish = () => show('end');
    btn.addEventListener('click', () => {
      byHand = true;
      if (state === 'play') pause();
      else {
        if (state === 'end') seek(0);
        play();
      }
    });
    steps.forEach((b, i) =>
      b.addEventListener('click', () => {
        byHand = true;
        seek(starts[i]);
        play();
      })
    );
    seek(0);
    show('idle');
    /* 화면에 들어오면 시작하고, 벗어나면 멈춘다. 직접 멈춘 것은 건드리지 않는다 */
    new IntersectionObserver(
      (es, io) => {
        if (!root.isConnected) {
          io.disconnect();
          return;
        }
        const inView = es[es.length - 1].isIntersecting;
        if (inView && !byHand && state !== 'play') {
          if (state === 'end') return;
          play();
        } else if (!inView && state === 'play') {
          pause();
          byHand = false;
        }
      },
      { threshold: 0.55 }
    ).observe(root.firstElementChild);
  }

  /* ---------- 1. 결과 그림 ---------- */
  function wrapSvg(nodes, cls) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', cls);
    nodes[0].parentNode.insertBefore(g, nodes[0]);
    nodes.forEach((n) => g.appendChild(n));
    return g;
  }
  const POP = [
    { opacity: 0, transform: 'scale(.6)' },
    { opacity: 1, transform: 'scale(1.05)', offset: 0.7 },
    { opacity: 1, transform: 'scale(1)' }
  ];
  const RISE = [
    { opacity: 0, transform: 'translateY(16px)' },
    { opacity: 1, transform: 'none' }
  ];
  const WIPE = [{ clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -4% -10% 0)' }];
  const FADE = [{ opacity: 0 }, { opacity: 1 }];

  function startResult(root) {
    const id = root.dataset.play,
      d = DEMO[id],
      $ = (s) => Array.prototype.slice.call(root.querySelectorAll(s));
    const stage = root.querySelector('.pl-stage'),
      r = root.querySelector('.pl-r'),
      scene = root.querySelector('.pl-in');
    const art = r.querySelector('svg.art');
    if (id === 'character')
      Array.prototype.slice.call(art.children, 0, 3).forEach((g, i) => wrapSvg([g], 'w w' + (i + 1)));
    if (id === 'solar') {
      const p = Array.prototype.slice.call(art.querySelector('g').children);
      [[0], [1], [2, 3], [4], [5, 6], [7, 8]].forEach((k) =>
        wrapSvg(
          k.map((n) => p[n]),
          'w'
        )
      );
    }
    if (id === 'quiz') {
      const p = Array.prototype.slice.call(art.querySelectorAll('g g > *'));
      [0, 1, 2, 3].forEach((k) => wrapSvg(p.slice(k * 3, k * 3 + 3), 'w w' + k));
    }
    /* 짚을 곳은 그림 크기에 대한 비율로 재 둔다(화면이 커지고 작아져도 맞게) */
    const box = stage.getBoundingClientRect(),
      all = Array.prototype.slice.call(r.querySelectorAll(d.at[0]));
    const hits = [all[d.at[1]]]
      .concat(d.at[2] ? [all[d.at[1] + d.at[2] - 1]] : [])
      .filter(Boolean)
      .map((e) => e.getBoundingClientRect());
    const ring = root.querySelector('.pl-ring'),
      tip = root.querySelector('.pl-tip');
    if (hits.length && box.width) {
      const pad = box.width * 0.014,
        L = Math.min(...hits.map((h) => h.left)) - box.left - pad,
        R = Math.max(...hits.map((h) => h.right)) - box.left + pad,
        U = Math.min(...hits.map((h) => h.top)) - box.top - pad,
        D = Math.max(...hits.map((h) => h.bottom)) - box.top + pad;
      const pc = (v, w) => ((v / w) * 100).toFixed(2) + '%';
      ring.style.cssText =
        'left:' +
        pc(L, box.width) +
        ';top:' +
        pc(U, box.height) +
        ';width:' +
        pc(R - L, box.width) +
        ';height:' +
        pc(D - U, box.height);
    }
    const chars = scene.querySelectorAll('.ch'),
      files = scene.querySelectorAll('.pl-file');
    const t1 = 700 + files.length * 260 + chars.length * 42,
      a = Math.max(2600, t1 + 900),
      b = a + 3300,
      end = b + 2900;
    Player(root, [0, a, b], end, (add) => {
      /* 넣기 */
      Array.prototype.forEach.call(files, (f, i) =>
        add(
          f,
          [
            { opacity: 0, transform: 'translateY(-26px) rotate(-5deg)' },
            { opacity: 1, transform: 'none' }
          ],
          250 + i * 260,
          420
        )
      );
      Array.prototype.forEach.call(chars, (c, i) => add(c, FADE, 550 + files.length * 260 + i * 42, 20, 'linear'));
      add(
        scene.querySelector('.pl-send'),
        [{ transform: 'scale(1)' }, { transform: 'scale(.8)' }, { transform: 'scale(1)' }],
        a - 620,
        320
      );
      $('.pl-tpl').forEach((e, i) => add(e, POP, 80 + i * 90, 420));
      $('.pl-wave i').forEach((e, i) =>
        add(
          e,
          [
            { transform: 'scaleY(.2)' },
            { transform: 'scaleY(1)' },
            { transform: 'scaleY(.35)' },
            { transform: 'scaleY(.9)' },
            { transform: 'scaleY(.2)' }
          ],
          i * 45,
          a - 700,
          'ease-in-out'
        )
      );
      $('.say').forEach((e, i) => add(e, RISE, 500 + i * 900, 420));
      $('.pl-shots svg').forEach((e, i) => add(e, POP, 250 + (i % 6) * 260 + (i > 5 ? 130 : 0), 320));
      if (d.hit != null) {
        const hand = scene.querySelector('.pl-hand'),
          t = $('.pl-tpl')[d.hit].getBoundingClientRect(),
          s = scene.getBoundingClientRect();
        const x = ((t.left + t.width * 0.6 - s.left) / s.width) * 100,
          y = ((t.top + t.height * 0.62 - s.top) / s.height) * 100;
        add(hand, [{ transform: 'translate(88%,92%)' }, { transform: 'translate(' + x + '%,' + y + '%)' }], 900, 900);
        add($('.pl-tpl')[d.hit], [{ boxShadow: '0 0 0 0 #1568D200' }, { boxShadow: '0 0 0 4px #1568D2' }], 1850, 200);
      }
      add(
        scene,
        [
          { opacity: 1, transform: 'none', visibility: 'visible' },
          { opacity: 0, transform: 'translateY(-7%)', visibility: 'hidden' }
        ],
        a - 260,
        420
      );
      /* 만들기 */
      const s0 = a + 60;
      if (id === 'print') {
        add(r.querySelector('.sd'), FADE, s0 + 700, 400);
        add(r.querySelector('.mid'), RISE, s0, 420);
        add(r.querySelector('.lf'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], s0 + 380, 620);
        add(r.querySelector('.rt'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], s0 + 620, 620);
        add(r.querySelector('.old'), [{ opacity: 1 }, { opacity: 0 }], s0 + 1650, 200);
        $('.pl-r .new').forEach((e, i) => add(e, FADE, s0 + 1800 + i * 330, 320));
      } else if (id === 'slides') {
        $('.pl-sl').forEach((e, i) => {
          add(e, RISE, s0 + i * 800, 520);
          add(e.querySelector('b'), WIPE, s0 + 250 + i * 800, 520);
        });
      } else if (id === 'notice') {
        $('.pl-r .bb').forEach((e, i) => add(e, RISE, s0 + 100 + i * 1100, 560));
      } else if (art) {
        const g = Array.prototype.slice.call(art.querySelectorAll('.w'));
        if (id === 'solar') {
          g.forEach((e, i) =>
            add(
              e,
              [
                { opacity: 0, transform: 'translateX(-90px)' },
                { opacity: 1, transform: 'none' }
              ],
              s0 + i * 260,
              620
            )
          );
          art.querySelectorAll('text').forEach((e, i) => add(e, FADE, s0 + 2000 + i * 200, 300));
        } else g.forEach((e, i) => add(e, POP, s0 + 200 + i * (id === 'quiz' ? 380 : 650), 460));
        if (id === 'character')
          Array.prototype.forEach.call(art.lastElementChild.children, (e, i) =>
            add(e, FADE, s0 + 500 + (i >> 1) * 650, 300)
          );
      } else {
        /* 문서: 같은 줄에 있는 것끼리 묶어 위에서부터 써 내려간다 */
        const parts = $('.pl-r .sh>b,.pl-r .sh>p,.pl-r dt,.pl-r dd,.pl-r .tb>i,.pl-r .ck>*,.pl-r .bar>i'),
          at = parts.map((e) => Math.round(e.getBoundingClientRect().top / 6));
        const rows = at.filter((y, i) => at.indexOf(y) === i).sort((x, y) => x - y);
        const gap = Math.min(520, 2500 / rows.length);
        add(r.querySelector('.sh'), RISE, a - 200, 460);
        parts.forEach((e, i) => add(e, e.tagName === 'svg' ? POP : WIPE, s0 + rows.indexOf(at[i]) * gap, 480));
        $('.pl-r .bar em').forEach((e, i) =>
          add(e, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], s0 + 700 + i * 250, 1100)
        );
      }
      /* 확인하기 */
      if (id === 'quiz')
        $('.w0,.w2,.w3').forEach((e) => add(e, [{ opacity: 1 }, { opacity: 0.3 }], b, 300, '', 'forwards'));
      if (id === 'character')
        $('.w1,.w3').forEach((e) => add(e, [{ opacity: 1 }, { opacity: 0.35 }], b, 300, '', 'forwards'));
      /* 결과를 조금 줄여 아래에 설명 자리를 낸다 */
      if (id !== 'solar')
        add(r, [{ transform: 'none' }, { transform: 'scale(' + (box.width < 460 ? 0.8 : 0.84) + ')' }], b, 420);
      add(
        ring,
        [
          { opacity: 0, transform: 'scale(1.25)' },
          { opacity: 1, transform: 'none' }
        ],
        b + 120,
        420
      );
      add(
        tip,
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' }
        ],
        b + 480,
        320
      );
    });
  }

  /* ---------- 2. 화면 그림: 누를 곳으로 다가간다 ---------- */
  function startShot(root) {
    const wrap = root.querySelector('.g-shot-wrap'),
      cam = wrap.querySelector('.pl-cam'),
      img = cam.querySelector('img');
    const marks = Array.prototype.slice.call(cam.querySelectorAll('.g-mark'));
    if (!marks.length) return;
    const w = wrap.clientWidth || 800,
      most = Math.min(2.3, Math.max(1.25, ((img.naturalWidth || 1200) * 1.35) / w));
    const pos = marks.map((m) => ['left', 'top', 'width', 'height'].map((k) => parseFloat(m.style[k])));
    const zoom = pos.map((p) => Math.max(1, Math.min(most, 88 / p[2], 78 / p[3])));
    const view = pos.map((p, i) => {
      const s = zoom[i],
        c = (at) => Math.min(0, Math.max(100 - 100 * s, 50 - s * at));
      return 'translate(' + c(p[0] + p[2] / 2) + '%,' + c(p[1] + p[3] / 2) + '%) scale(' + s + ')';
    });
    const spot = pos.map(
      (p) => 'translate(' + (p[0] + p[2] * (p[2] > 40 ? 0.3 : 0.6)) + '%,' + (p[1] + p[3] * 0.6) + '%)'
    );
    const LEAD = 500,
      STEP = 3000,
      starts = marks.map((m, i) => (i ? LEAD + i * STEP : 0)),
      tail = LEAD + marks.length * STEP,
      total = tail + 1100;
    const hand = cam.querySelector('.pl-hand'),
      NONE = 'translate(0%,0%) scale(1)';
    Player(root, starts, total, (add) => {
      /* 카메라와 손은 한 줄로 이어진 움직임이라 시각마다 자리를 적어 한 번에 넘긴다 */
      const f = [{ transform: NONE, offset: 0 }],
        h = [{ transform: 'translate(50%,96%)', opacity: 0, offset: 0 }];
      marks.forEach((m, i) => {
        const t = LEAD + i * STEP;
        f.push(
          { transform: i ? view[i - 1] : NONE, offset: t / total, easing: 'ease-in-out' },
          { transform: view[i], offset: (t + 900) / total }
        );
        h.push(
          { transform: i ? spot[i - 1] : 'translate(50%,96%)', opacity: 1, offset: t / total, easing: 'ease-in-out' },
          { transform: spot[i], opacity: 1, offset: (t + 1000) / total }
        );
        add(m, [{ opacity: 0 }, { opacity: 1 }], t + 950, 250);
        const tap = m.querySelector('.pl-tap');
        tap.style.left = pos[i][2] > 40 ? '30%' : '60%';
        tap.style.top = '60%';
        add(
          tap,
          [
            { opacity: 0.55, transform: 'scale(0)' },
            { opacity: 0, transform: 'scale(1)' }
          ],
          t + 1250,
          650,
          'ease-out'
        );
      });
      f.push(
        { transform: view[view.length - 1], offset: tail / total, easing: 'ease-in-out' },
        { transform: NONE, offset: 1 }
      );
      h.push(
        { transform: spot[spot.length - 1], opacity: 1, offset: tail / total },
        { transform: spot[spot.length - 1], opacity: 0, offset: 1 }
      );
      add(cam, f, 0, total, 'linear');
      add(hand, h, 0, total, 'linear');
    });
  }

  window.NoanPlay = {
    Player: Player,
    still: still,
    result: resultHtml,
    bar: barHtml,
    hand: '<span class="pl-hand">' + HAND + '</span>',
    start: function (scope) {
      if (still) return;
      const go = () => {
        Array.prototype.forEach.call(scope.querySelectorAll('.play[data-play]'), (e) => {
          try {
            startResult(e);
          } catch (x) {
            e.classList.remove('is-live');
          }
        });
        Array.prototype.forEach.call(scope.querySelectorAll('.play.shot'), (e) => {
          const img = e.querySelector('img'),
            run = () => {
              if (e.isConnected)
                try {
                  startShot(e);
                } catch (x) {
                  e.classList.remove('is-live');
                }
            };
          if (img.complete && img.naturalWidth) run();
          else img.addEventListener('load', run, { once: true });
        });
      };
      /* 글꼴이 늦게 오면 짚을 자리가 어긋나므로 잠깐 기다린다 */
      const wait =
        document.fonts && document.fonts.ready
          ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))])
          : Promise.resolve();
      wait.then(() => requestAnimationFrame(go));
    }
  };
})();
