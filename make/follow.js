/* make/follow.js — 처음부터 따라가기: 로봇이 길을 걷고, 멈추는 곳마다 화면이 저절로 움직인다.
 *
 * 장면을 고치는 법
 *   caps       한 걸음마다 아래에 나오는 말. 말의 개수가 걸음의 개수다
 *   html       장면 그림. 아래 이름표로 언제 움직일지 정한다
 *     data-in="2"    2번째 걸음에 나타난다
 *     data-out="3"   3번째 걸음에 사라진다
 *     data-on="2"    2번째 걸음부터 is-on 이 붙는다 (색이 바뀌거나 표시가 켜진다)
 *     data-hit="2"   2번째 걸음에 손가락이 누른다
 */
(function () {
  'use strict';
  const U = window.NoanUI,
    $ = U.$,
    all = (root, query) => Array.from(root.querySelectorAll(query));
  const STEP_MS = 2600;

  /* ---------- 장면 그림에 쓰는 부품 ---------- */
  const me = (text, mark) => '<p class="fm me" ' + mark + '>' + text + '</p>';
  const ai = (text, mark) => '<div class="fm ai" ' + mark + '>' + U.bot(2) + '<p>' + text + '</p></div>';
  const quiz = '<img src="make/video/quiz.webp" alt="" width="960" height="540">';
  const kind = (icon, name, line, rows, marks) =>
    '<div class="kd" ' +
    marks +
    '><svg viewBox="0 0 80 60" aria-hidden="true">' +
    icon +
    '</svg><b>' +
    name +
    '</b><p>' +
    line +
    '</p><ul>' +
    rows.map(([good, text]) => '<li class="' + (good ? 'yes' : 'no') + '">' + text + '</li>').join('') +
    '</ul></div>';
  const INK = 'fill="none" stroke="#16233A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
  const ICON = {
    file:
      '<path d="M24 6h22l12 12v36H24z" fill="#fff" stroke="#16233A" stroke-width="4" stroke-linejoin="round"/><path d="M46 6v12h12M32 32h18M32 42h12" ' +
      INK +
      '/>',
    link:
      '<circle cx="40" cy="30" r="23" fill="#fff" stroke="#16233A" stroke-width="4"/><path d="M17 30h46M40 7q-17 23 0 46M40 7q17 23 0 46" ' +
      INK +
      '/>',
    app:
      '<rect x="12" y="8" width="56" height="36" rx="5" fill="#fff" stroke="#16233A" stroke-width="4"/><path d="M40 8v36M12 26h56M28 54h24" ' +
      INK +
      '/>',
    board: '<rect x="8" y="8" width="64" height="36" rx="4" fill="#16233A"/><path d="M28 54h24" ' + INK + '/>',
    tablet:
      '<rect x="22" y="4" width="36" height="52" rx="6" fill="#fff" stroke="#16233A" stroke-width="4"/><path d="M31 16h7v7h-7zM43 16h7v7h-7zM31 28h7v7h-7zM44 30h5v5h-5z" fill="#16233A"/>',
    paper:
      '<path d="M22 6h26l10 10v38H22z" fill="#fff" stroke="#16233A" stroke-width="4" stroke-linejoin="round"/><path d="M31 26h18M31 35h18M31 44h11" ' +
      INK +
      '/>'
  };

  /* ---------- 일곱 장면 ---------- */
  const SCENES = [
    {
      name: '고르기',
      title: '무엇으로 만들지 정해요',
      caps: [
        '<b>파일 하나</b>는 두 번 누르면 열려요. 인터넷이 없어도 돼요.',
        '<b>인터넷 주소</b>는 휴대폰과 태블릿으로 다 같이 볼 때 좋아요.',
        '<b>윈도우 프로그램</b>은 내 컴퓨터의 사진이나 엑셀을 한꺼번에 정리할 때 좋아요. 처음 열 때 경고가 뜰 수 있어요.',
        '처음이면 <b>파일 하나</b>로 시작해요. 나중에 주소로 바꿀 수 있어요.'
      ],
      html:
        '<div class="kds">' +
        kind(
          ICON.file,
          '파일 하나',
          '두 번 누르면 끝',
          [
            [1, '인터넷 없이'],
            [1, '설치 없이']
          ],
          'data-in="1" data-on="4"'
        ) +
        kind(
          ICON.link,
          '인터넷 주소',
          '누르면 바로',
          [
            [1, '휴대폰에서도'],
            [0, '인터넷이 필요해요']
          ],
          'data-in="2"'
        ) +
        kind(
          ICON.app,
          '윈도우 프로그램',
          '컴퓨터에 설치',
          [
            [1, '많은 파일 정리'],
            [0, '태블릿은 안 돼요']
          ],
          'data-in="3"'
        ) +
        '</div>'
    },
    {
      name: '가짜 이름',
      title: '연습은 가짜 이름으로 해요',
      caps: [
        '진짜 명단에는 학생 정보가 있어요. AI에게 보내지 않아요.',
        'AI에게 <b>가짜 이름</b>을 만들어 달라고 해요.',
        '가짜로 해 보고 잘 되면, 진짜 이름은 완성된 파일에서 선생님이 직접 넣어요.'
      ],
      copy: '연습에 쓸 가짜 이름과 점수를 10개 만들어 줘.',
      html:
        '<div class="two"><div class="sheet" data-in="1" data-on="1"><b>진짜 명단</b><p>이름과 점수</p><p>이름과 점수</p><p>이름과 점수</p><i class="stop">보내지 않아요</i></div>' +
        '<div>' +
        me('가짜 이름과 점수를 만들어 줘', 'data-in="2"') +
        '<div class="sheet ok" data-in="3"><b>연습 명단</b><p>별님 <span>90</span></p><p>달님 <span>85</span></p><p>해님 <span>95</span></p></div></div></div>'
    },
    {
      name: '부탁하기',
      title: '누가, 무엇을, 어떻게를 말해요',
      caps: [
        '<b>누가</b> 쓰는지 말해요. 어려운 정도가 달라져요.',
        '<b>무엇을</b> 만들지 말해요. 단원 이름을 넣으면 더 좋아요.',
        '<b>어떻게</b> 쓸지 말해요. 칠판이면 글자가 커져요.',
        '한 번에 한 가지만 부탁해요. 그러면 AI가 덜 헷갈려요.'
      ],
      copy: '중2 과학 빛과 파동 퀴즈쇼 만들어 줘. 칠판에 띄워서 모둠 4개가 겨루게 할 거야.',
      html:
        '<div class="ask5"><p class="bricks"><span class="bk y" data-in="1">중2</span><span class="bk b" data-in="2">과학 빛과 파동 퀴즈쇼</span><span class="bk g" data-in="3">칠판에서 모둠 4개로</span><span data-in="3">만들어 줘</span></p>' +
        ai('좋아요. 바로 만들게요!', 'data-in="4"') +
        '</div>'
    },
    {
      name: '허락하기',
      title: 'AI가 물어보면 읽고 눌러요',
      caps: [
        'AI는 중요한 일을 하기 전에 물어볼 때가 있어요.',
        '<b>새로 만들기</b>는 괜찮아요. 읽어 보고 허락해요.',
        '<b>지우기</b>와 <b>보내기</b>는 조심해요.',
        '모르겠으면 거절하고 물어봐요. 거절해도 고장 나지 않아요.'
      ],
      copy: '방금 하려던 일이 무엇인지 쉬운 말로 알려 줘.',
      html:
        '<div class="two"><div class="dlg" data-in="1"><b>새 파일을 만들까요?</b><p>퀴즈쇼.html</p><div><span>거절</span><span class="yes2" data-hit="2" data-on="2">허락</span></div></div>' +
        '<div class="dlg" data-in="3"><b>원래 파일을 지울까요?</b><p>수업자료.pptx</p><div><span class="no2" data-hit="4" data-on="4">거절</span><span>허락</span></div></div></div>'
    },
    {
      name: '해 보기',
      title: '학생이 되어 직접 해 봐요',
      caps: [
        '파일을 두 번 눌러 열어요.',
        '정답을 하나씩 직접 풀어 봐요.',
        '뒷자리에 가서 글자가 보이는지 봐요.',
        '일부러 틀려 봐요. 이상한 곳은 그때 잘 보여요.'
      ],
      copy: '모든 문제를 처음부터 다시 풀고, 답이 다른 문제를 알려 줘.',
      html:
        '<div class="two wide"><div class="scr" data-in="1" data-hit="1">' +
        quiz +
        '</div><ul class="tick"><li data-on="2">정답이 맞아요</li><li data-on="3">뒷자리에서 보여요</li><li data-on="4">틀려도 멈추지 않아요</li></ul></div>'
    },
    {
      name: '고치기',
      title: '화면 사진을 보여 주고 고쳐요',
      caps: [
        '이상한 곳을 찾았어요. 글자가 잘렸어요.',
        '<b>윈도우 키 + Shift + S</b>를 누르고 이상한 곳을 끌어서 찍어요. 맥은 <b>Command + Shift + 4</b>예요.',
        '대화창에 <b>Ctrl + V</b>로 붙이고, 고칠 곳을 한 가지만 말해요.',
        '다시 열어 봐요. 될 때까지 이 순서를 되풀이하면 돼요.'
      ],
      copy: '사진에 보이는 글자가 잘렸어. 그곳만 고쳐 줘.',
      html:
        '<div class="two"><div class="card6" data-in="1"><p class="cut" data-on="4"><span>빛이 거울에서 튕겨 나오는 현상은 무엇일까요?</span></p><i class="ring" data-in="1" data-out="4"></i><i class="snap" data-in="2" data-out="3"></i></div>' +
        '<div><p class="keys" data-in="2" data-out="3"><kbd>윈도우</kbd><kbd>Shift</kbd><kbd>S</kbd></p>' +
        me('<span class="shot">빛이 거울에서 튕겨</span>글자가 잘렸어. 고쳐 줘', 'data-in="3"') +
        ai('고쳤어요!', 'data-in="4"') +
        '</div></div>'
    },
    {
      name: '나눠 주기',
      title: '쓰는 곳에 맞게 나눠 줘요',
      caps: [
        '완성했어요! 나눠 주기 전에 학생 정보가 없는지 한 번 더 봐요.',
        '<b>칠판</b>에는 파일을 열어서 크게 띄워요.',
        '<b>태블릿</b>에는 주소를 QR로 만들어서 보여 줘요.',
        '<b>종이</b>로 줄 때는 인쇄용으로 바꿔 달라고 해요.'
      ],
      html:
        '<div class="give"><div class="gf" data-in="1">' +
        quiz +
        '<b>퀴즈쇼.html</b></div><div class="gw">' +
        [
          ['board', '칠판', 2],
          ['tablet', '태블릿', 3],
          ['paper', '종이', 4]
        ]
          .map(
            ([icon, name, n]) =>
              '<div data-on="' +
              n +
              '"><i></i><svg viewBox="0 0 80 60" aria-hidden="true">' +
              ICON[icon] +
              '</svg><b>' +
              name +
              '</b></div>'
          )
          .join('') +
        '</div></div>',
      end: '<a class="go" href="safe.html">주기 전에 확인하기</a><a class="go2" href="share.html">나눠 주는 방법 자세히</a>'
    }
  ];

  /* ---------- 막혔을 때 ---------- */
  const FIXES = [
    {
      name: '빨간 글씨가 나와요',
      caps: [
        '어려운 영어가 나왔어요. 읽지 않아도 돼요.',
        '글자를 모두 복사해서 AI에게 그대로 붙여요.',
        'AI가 까닭을 찾아서 고쳐요.'
      ],
      copy: '이런 글이 나왔어. 왜 그런지 쉬운 말로 알려 주고 고쳐 줘: ',
      html:
        '<div class="two"><div class="err" data-in="1" data-on="2">Error: something is not defined</div><div>' +
        me('이런 글이 나왔어. 고쳐 줘', 'data-in="2"') +
        ai('이름 하나를 잘못 적었어요. 고쳤어요!', 'data-in="3"') +
        '</div></div>'
    },
    {
      name: '모양이 이상해요',
      caps: [
        '글자가 겹쳤어요. 말로 설명하기 어려워요.',
        '화면을 찍어서 붙이면 AI가 눈으로 볼 수 있어요.',
        '그곳만 고쳐졌어요.'
      ],
      copy: '붙인 사진에서 글자가 겹친 곳만 고쳐 줘.',
      html:
        '<div class="two"><div class="card6 lap" data-in="1" data-on="3"><p>1모둠</p><p>120점</p></div><div>' +
        me('<span class="shot">1모둠120점</span>여기만 고쳐 줘', 'data-in="2"') +
        ai('사이를 띄웠어요!', 'data-in="3"') +
        '</div></div>'
    },
    {
      name: '너무 많이 바뀌었어요',
      caps: [
        '글자 크기만 부탁했는데 색까지 바뀌었어요.',
        '바꿀 것과 그대로 둘 것을 함께 말해요.',
        '부탁한 것만 바뀌었어요.'
      ],
      copy: '방금 부탁한 것만 바꾸고, 나머지는 바꾸기 전과 똑같이 해 줘.',
      html:
        '<div class="two"><div class="card6 hue" data-in="1" data-on="3"><p>퀴즈쇼</p></div><div>' +
        me('부탁한 것만 바꾸고 나머지는 그대로 해 줘', 'data-in="2"') +
        ai('색을 되돌리고 글자만 키웠어요!', 'data-in="3"') +
        '</div></div>'
    },
    {
      name: '아까가 더 좋았어요',
      caps: [
        '고칠수록 이상해질 때가 있어요.',
        '바꾸기 전으로 되돌려 달라고 해요.',
        '다음부터는 마음에 들 때마다 파일을 따로 저장해 둬요.'
      ],
      copy: '바꾸기 전으로 되돌려 줘. 그리고 무엇이 달라졌는지 알려 줘.',
      html:
        '<div class="vers"><span data-in="1">퀴즈쇼 1</span><span data-in="1" data-on="2" data-hit="2">퀴즈쇼 2</span><span data-in="1" data-out="2">퀴즈쇼 3</span></div>' +
        ai('두 번째 것으로 돌아왔어요!', 'data-in="3"')
    }
  ];

  /* ---------- 장면을 움직이는 기계 ---------- */
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';

  function player(root, scenes, opt) {
    let scene = 0,
      step = 0,
      timer = 0,
      playing = false,
      wanted = !U.still,
      seen = false;
    root.innerHTML =
      opt.picker +
      '<div class="stage7"></div><div class="cap7"><p class="say7" aria-live="polite"></p><div class="ctl7"><button type="button" class="rb" data-do="prev" aria-label="앞으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="rb big" data-do="play"></button><button type="button" class="rb" data-do="next" aria-label="다음으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div><div class="more7"></div>';
    const stage = $('.stage7', root),
      say = $('.say7', root),
      more = $('.more7', root),
      playBtn = $('[data-do="play"]', root);

    function face() {
      playBtn.innerHTML = playing ? PAUSE : PLAY;
      playBtn.setAttribute('aria-label', playing ? '잠시 멈추기' : '저절로 보기');
    }
    function finger() {
      const hand = $('.tp', stage),
        goal = $('[data-hit="' + step + '"]', stage);
      hand.hidden = !goal;
      if (!goal) return;
      const box = stage.getBoundingClientRect(),
        spot = goal.getBoundingClientRect();
      hand.style.left = spot.left - box.left + spot.width * 0.6 + 'px';
      hand.style.top = spot.top - box.top + spot.height * 0.6 + 'px';
    }
    function paint() {
      const now = scenes[scene];
      all(stage, '[data-in],[data-out],[data-on]').forEach((el) => {
        const { in: from = 0, out = 99, on = 99 } = el.dataset;
        el.classList.toggle('is-in', step >= +from && step < +out);
        el.classList.toggle('is-on', step >= +on);
      });
      say.innerHTML = '<b class="nn">' + step + '</b><span>' + now.caps[step - 1] + '</span>';
      finger();
      if (opt.onStep) opt.onStep(scene, step, now.caps.length);
    }
    function open(index, at) {
      scene = index;
      step = at || 1;
      const now = scenes[scene];
      stage.innerHTML =
        (now.title ? '<h3>' + now.title + '</h3>' : '') +
        '<div class="in7" aria-hidden="true">' +
        now.html +
        '</div>' +
        U.HAND;
      more.innerHTML =
        (now.copy ? '<p>이렇게 말해요</p>' + U.cp(now.copy) : '') +
        (now.end ? '<div class="acts">' + now.end + '</div>' : '');
      all(root, '[data-scene]').forEach((b) => {
        b.setAttribute('aria-current', String(+b.dataset.scene === scene));
        b.classList.toggle('was', +b.dataset.scene < scene);
      });
      /* 처음 모습을 먼저 그려야 나타나는 움직임이 보인다 */
      requestAnimationFrame(() => requestAnimationFrame(paint));
    }
    function move(by) {
      const last = scenes[scene].caps.length;
      if (step + by >= 1 && step + by <= last) {
        step += by;
        paint();
        return true;
      }
      const to = scene + by;
      if (to < 0 || to >= scenes.length) return false;
      open(to, by < 0 ? scenes[to].caps.length : 1);
      return true;
    }
    function tick() {
      clearTimeout(timer);
      if (!playing) return;
      const words = scenes[scene].caps[step - 1].replace(/<[^>]+>/g, '').length;
      timer = setTimeout(
        () => {
          const moved = opt.stay && step === scenes[scene].caps.length ? false : move(1);
          if (moved) tick();
          else {
            wanted = false;
            setPlaying(false);
          }
        },
        STEP_MS + words * 45
      );
    }
    function setPlaying(on) {
      playing = on;
      face();
      tick();
    }

    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-scene]'),
        button = e.target.closest('[data-do]');
      if (pick) {
        open(+pick.dataset.scene);
        wanted = !U.still;
        setPlaying(wanted);
      } else if (button && button.dataset.do === 'play') {
        const atEnd = step === scenes[scene].caps.length && (opt.stay || scene === scenes.length - 1);
        if (!playing && atEnd) open(opt.stay ? scene : 0);
        wanted = !playing;
        setPlaying(wanted);
      } else if (button) {
        wanted = false;
        setPlaying(false);
        move(button.dataset.do === 'next' ? 1 : -1);
      }
    });
    addEventListener('resize', finger);
    if (window.IntersectionObserver)
      new IntersectionObserver(
        (entries) => {
          const visible = entries[entries.length - 1].isIntersecting;
          if (visible && !seen) {
            seen = true;
            open(scene);
          }
          if (visible !== playing) setPlaying(visible && wanted);
        },
        { threshold: 0.35 }
      ).observe(stage);
    open(0);
    face();
    return { open };
  }

  /* ---------- 길과 로봇 ---------- */
  const road =
    '<div class="road" role="group" aria-label="일곱 걸음 고르기"><span class="line" aria-hidden="true"><i></i></span><span class="walk" aria-hidden="true">' +
    U.bot(2) +
    '</span>' +
    SCENES.map(
      (s, i) => '<button type="button" data-scene="' + i + '"><span>' + (i + 1) + '</span>' + s.name + '</button>'
    ).join('') +
    '</div>';
  const trip = $('#trip');
  player(trip, SCENES, {
    picker: road,
    onStep: (scene, step, steps) => {
      const far = (scene + (step - 1) / steps) / (SCENES.length - 1);
      $('.road', trip).style.setProperty('--far', Math.min(far, 1).toFixed(3));
      const now = $('.road [data-scene="' + scene + '"]', trip),
        box = $('.road', trip);
      if (step === 1 && box.scrollWidth > box.clientWidth)
        box.scrollTo({ left: now.offsetLeft - box.clientWidth / 2 + 40, behavior: U.still ? 'auto' : 'smooth' });
    }
  });
  const picks = (list, label) =>
    '<div class="pk7" role="group" aria-label="' +
    label +
    '">' +
    list.map((s, i) => '<button type="button" data-scene="' + i + '">' + s.name + '</button>').join('') +
    '</div>';
  player($('#fix'), FIXES, { picker: picks(FIXES, '막힌 까닭 고르기'), stay: true });

  /* ---------- 목록에 없는 것: 여섯 칸을 채우면 부탁 글이 된다 ---------- */
  const PLAN = [
    ['쓰는 사람', ['중2 학생', '우리 학교 선생님', '행사에 온 손님'], '누가 쓰는지에 따라 말과 글자 크기가 달라져요.'],
    [
      '하는 일',
      ['준비물을 잊지 않게 알려 주기', '실험 결과를 표로 모으기', '낱말을 재미있게 외우기'],
      '무엇이 불편했는지 떠올려 보세요.'
    ],
    ['넣는 것', ['낱말과 뜻', '숫자', '날짜와 할 일'], '화면에 적거나 고르는 것이에요.'],
    ['나오는 것', ['큰 글씨 한 화면', '점수와 순위', '막대그래프'], '다 끝나면 보고 싶은 모습이에요.'],
    [
      '지킬 것',
      ['학생 이름을 묻지 않기', '인터넷 없이도 되기', '태블릿에서 손가락으로 되기'],
      '안 되면 곤란한 것을 적어요.'
    ],
    [
      '보기',
      ['「사과」를 누르면 「apple」이 나와요', '3을 넣으면 막대가 3칸 올라가요', '오늘 할 일이 맨 위에 보여요'],
      '한 가지만 예로 들어도 AI가 훨씬 잘 알아들어요.'
    ]
  ];
  const plan = $('#plan'),
    values = PLAN.map((p) => p[1][0]);
  /* 쓰던 글은 이 탭을 닫을 때까지만 기억한다 */
  try {
    const kept = JSON.parse(sessionStorage.getItem('noan-plan'));
    if (Array.isArray(kept) && kept.length === values.length) kept.forEach((v, i) => (values[i] = String(v)));
  } catch (e) {
    /* 저장이 막혀도 괜찮다 */
  }
  let at = 0;
  plan.innerHTML =
    '<div class="pl7"><div class="q7"></div><div class="lt7"><b>AI에게 보낼 글</b><ol></ol><p class="tail">모르는 것은 만들기 전에 나에게 물어봐 줘.</p><div class="out7"></div></div></div>';
  const letter = () =>
    '이런 것을 만들어 줘.\n' +
    PLAN.map((p, i) => p[0] + ': ' + values[i]).join('\n') +
    '\n모르는 것은 만들기 전에 나에게 물어봐 줘.';
  function drawLetter() {
    try {
      sessionStorage.setItem('noan-plan', JSON.stringify(values));
    } catch (e) {
      /* 저장이 막혀도 괜찮다 */
    }
    $('ol', plan).innerHTML = PLAN.map(
      (p, i) =>
        '<li class="' +
        (i === at ? 'now' : '') +
        '"><button type="button" data-row="' +
        i +
        '"><small>' +
        p[0] +
        '</small><span>' +
        U.esc(values[i]) +
        '</span></button></li>'
    ).join('');
    $('.out7', plan).innerHTML =
      '<button type="button" class="go" data-text="' + encodeURIComponent(letter()) + '">모두 복사하기</button>';
  }
  function drawAsk(focus) {
    const [name, options, why] = PLAN[at];
    $('.q7', plan).innerHTML =
      '<p class="no">' +
      PLAN.length +
      '칸 가운데 ' +
      (at + 1) +
      '번째</p><h3 tabindex="-1">' +
      name +
      '</h3><p class="hint2">' +
      why +
      '</p><div class="op7">' +
      options
        .map(
          (o, i) =>
            '<button type="button" data-pick="' + i + '" aria-pressed="' + (values[at] === o) + '">' + o + '</button>'
        )
        .join('') +
      '</div><label class="own7">직접 적기<input id="own" maxlength="60" autocomplete="off" value="' +
      (options.includes(values[at]) ? '' : U.esc(values[at])) +
      '" placeholder="학생 이름은 적지 않아요"></label><div class="mv"><button type="button" class="go2" data-row="' +
      (at - 1) +
      '"' +
      (at ? '' : ' disabled') +
      '>이전</button>' +
      (at < PLAN.length - 1
        ? '<button type="button" class="go" data-row="' + (at + 1) + '">다음: ' + PLAN[at + 1][0] + '</button>'
        : '') +
      '</div>';
    if (focus) $('h3', plan).focus({ preventScroll: true });
  }
  plan.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]'),
      row = e.target.closest('[data-row]');
    if (pick) {
      values[at] = PLAN[at][1][+pick.dataset.pick];
      drawAsk();
      drawLetter();
      $('[data-pick="' + pick.dataset.pick + '"]', plan).focus();
    } else if (row && !row.disabled) {
      at = +row.dataset.row;
      drawAsk(true);
      drawLetter();
    }
  });
  plan.addEventListener('input', (e) => {
    if (e.target.id !== 'own') return;
    values[at] = e.target.value.trim() || PLAN[at][1][0];
    all(plan, '[data-pick]').forEach((b, i) => b.setAttribute('aria-pressed', String(values[at] === PLAN[at][1][i])));
    drawLetter();
  });
  drawAsk();
  drawLetter();
})();
