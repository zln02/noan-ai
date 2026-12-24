/* make/sites.js — 쓸 만한 다른 사이트. 목록은 여기에서만 고친다.
   사이트: [이름, 만든 곳, 한 줄, 그림, 주소, [꼬리표], [쓰는 순서 3], 비슷하게 만들 우리 자료 id, 직접 열어 확인했는지] */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$;
  const SEEN = '2026년 12월 24일';
  const S = [
    [
      'play',
      '바로 하는 게임',
      '오늘 수업에서 바로 쓸 게임이 필요할 때',
      'y',
      [
        [
          '도름스 오락실',
          '선생님들이 함께 만드는 모임',
          '선생님들이 만든 수업 게임이 350개 넘게 모여 있어요.',
          '@pad',
          'https://dorms.school/arcade',
          ['초중고', '여러 과목'],
          [
            '「교과별」을 눌러 내 과목을 골라요.',
            '게임을 하나 열어 선생님이 먼저 해 봐요.',
            '학생에게는 게임 주소만 보내요.'
          ],
          'g-board',
          1
        ],
        [
          '현게임',
          '초등학교 선생님',
          '반 전체가 번호 네 자리로 함께 들어와서 하는 복습 게임이에요.',
          'hyungame',
          'https://www.hyungame.com/arcade/',
          ['초3부터 초6', '국어 수학 사회 과학 영어'],
          ['학년과 과목을 골라요.', '게임마다 있는 「설명서」를 읽어요.', '선생님이 방을 만들고 번호를 칠판에 적어요.'],
          'quiz',
          1
        ],
        [
          'EBSMath',
          'EBS',
          '수학 단원마다 짧은 영상과 게임이 있어요.',
          '@num',
          'https://www.ebsmath.co.kr/',
          ['초중고', '수학'],
          ['학년과 단원을 골라요.', '영상이나 게임을 하나 열어 봐요.', '끝나면 어떻게 풀었는지 말해 보게 해요.'],
          'g-match',
          0
        ]
      ]
    ],
    [
      'lab',
      '실험과 그래프',
      '눈으로 보기 어려운 것을 움직여 보여 주고 싶을 때',
      'b',
      [
        [
          'PhET',
          '미국 콜로라도 대학교',
          '빛, 힘, 전기를 화면에서 실험해요. 한국어로 볼 수 있어요.',
          'phet',
          'https://phet.colorado.edu/ko/simulations/filter',
          ['무료', '과학 수학'],
          ['과목과 학년을 골라요.', '실험을 하나 열어요.', '학생이 바꿀 것을 한 가지만 정해요. 예: 마찰'],
          'w-speed',
          1
        ],
        [
          'GeoGebra',
          'GeoGebra',
          '점을 끌거나 숫자를 바꾸면 도형과 그래프가 따라 움직여요.',
          '@graph',
          'https://www.geogebra.org/materials?lang=ko',
          ['무료로 보기', '수학'],
          ['「기하」나 「함수」를 눌러요.', '활동을 하나 열어 숫자를 바꿔 봐요.', '「무엇이 달라졌나요?」라고 물어요.'],
          'w-speed',
          1
        ],
        [
          'KOSIS 통계놀이터',
          '국가데이터처',
          '인구, 지진, 재활용 같은 진짜 숫자를 그래프로 보여 줘요.',
          '@bars',
          'https://kosis.kr/edu/visualStats/index.do',
          ['그래프 보기는 로그인 없음', '사회 수학'],
          ['「비주얼 통계」에서 그래프를 골라요.', '우리 지역과 다른 지역을 견줘요.', '왜 다를지 이야기해요.'],
          '',
          1
        ]
      ]
    ],
    [
      'find',
      '수업 자료 찾기',
      '영상, 사진, 수업 순서가 필요할 때',
      'g',
      [
        [
          '에듀넷',
          '한국교육학술정보원',
          '교과서 단원에 맞는 자료와 평가 문항이 있어요.',
          '@book',
          'https://www.edunet.net/',
          ['일부는 로그인', '모든 과목'],
          ['단원 이름으로 찾아요.', '자료의 학년을 확인해요.', '써도 되는 범위를 읽고 받아요.'],
          '',
          1
        ],
        [
          '도름스 앱과 자료',
          '선생님들이 함께 만드는 모임',
          '게임 말고 수업과 학교 일에 쓰는 프로그램도 많아요.',
          'dorms',
          'https://dorms.school/apps',
          ['자료마다 로그인이 달라요'],
          ['분류에서 필요한 일을 골라요.', '「교육적 의도」를 먼저 읽어요.', '「앱 열기」를 눌러 써 봐요.'],
          '',
          1
        ],
        [
          '피클 PICL',
          'PICL',
          '다른 선생님이 짠 수업을 과목과 학년으로 찾아요.',
          'picl',
          'https://www.picl.fun/search?defaultActiveItem=LESSON&orderType=UPDATE',
          ['과목별 수업'],
          ['학교와 과목을 골라요.', '차시 순서를 살펴봐요.', '마음에 드는 활동 하나만 가져와요.'],
          'slides',
          0
        ]
      ]
    ],
    [
      'make',
      'AI 없이 만드는 도구',
      '직접 눌러서 간단히 만들고 싶을 때',
      'p',
      [
        [
          'ToolGenie 퀴즈',
          'ToolGenie',
          '문제를 붙여 넣으면 스스로 채점하는 퀴즈 주소가 나와요.',
          'quiz',
          'https://toolgenie.org/quiz-maker',
          ['가입 없음', '무료'],
          [
            '문제와 보기를 적거나 붙여 넣어요.',
            '「미리보기」로 풀어 봐요.',
            '「링크 복사」를 눌러 학생에게 보내요. 퀴즈가 주소 안에 들어 있으니 시험 말고 복습에 써요.'
          ],
          'quiz',
          1
        ],
        [
          'Twine',
          'Twine',
          '고르는 대로 이야기가 달라지는 이야기책을 만들어요.',
          'twine',
          'https://twinery.org/2/',
          ['가입 없음', '국어 사회'],
          ['새 이야기를 만들어요.', '첫 장면에 고를 것을 두 개 적어요.', '「Play」로 두 길을 모두 가 봐요.'],
          'escape',
          1
        ],
        [
          '기하공방',
          '도로로롱 선생님, 도름스',
          '블록을 쌓듯 조건을 넣으면 시험지에 넣을 도형이 그려져요.',
          'geolab',
          'https://dorms.school/apps/cfe4c10b-b184-4b33-ac00-6b4f56fef462',
          ['수학', '한글에 붙이기'],
          ['「앱 열기」를 눌러요.', '삼각형, 직각 같은 조건을 하나씩 넣어요.', '그림을 복사해서 한글에 붙여 넣어요.'],
          '',
          1
        ],
        [
          'Piskel',
          'Piskel',
          '네모 점을 찍어 움직이는 그림을 만들어요.',
          'piskel',
          'https://www.piskelapp.com/',
          ['미술 정보'],
          ['새 그림을 열어요.', '조금씩 다른 그림을 두세 장 그려요.', '움직이는 그림(GIF)으로 저장해요.'],
          '',
          0
        ]
      ]
    ],
    [
      'work',
      '학교 일 돕기',
      '안내문이나 시간표에 시간이 많이 들 때',
      'o',
      [
        [
          '쌤글',
          '쌤툴',
          '한글 파일을 설치 없이 열어 고치고 PDF로 저장해요.',
          '@doc',
          'https://ssamtool.com/tool/geul/guide/teachers/',
          ['무료', '구글 로그인'],
          ['쌤글을 열고 로그인해요.', '학교 양식을 끌어다 놓아요.', '고친 뒤 한글이나 PDF로 받아요.'],
          '',
          1
        ],
        [
          '문수네집',
          '초등학교 선생님',
          '가정통신문, 반 편성, 급식처럼 자주 하는 일을 돕는 앱 모음이에요.',
          '@home',
          'https://moonsunezip.com/',
          ['앱마다 비밀번호'],
          [
            '회원가입을 하면 비밀번호를 볼 수 있어요.',
            '「업무행정」을 눌러 앱을 골라요.',
            '학생 이름 대신 번호로 먼저 해 봐요.'
          ],
          't-teams',
          1
        ],
        [
          '더 시수 플랜',
          '갈루아 선생님, 도름스',
          '선생님마다 몇 시간씩 맡을지 여러 안을 나란히 견줘요.',
          'hours',
          'https://dorms.school/apps/710897e4-e079-4de7-8d9b-d74408a07bf7',
          ['중학교', '교과협의회'],
          ['「앱 열기」를 눌러요.', '학급 수와 선생님 수를 넣어요.', '여러 안을 띄워 놓고 함께 정해요.'],
          '',
          1
        ]
      ]
    ],
    [
      'learn',
      '더 배우기',
      'AI로 만드는 법을 차근차근 배우고 싶을 때',
      'y',
      [
        [
          'JYJ AI Lab',
          '부산의 현직 선생님',
          '자료 바꾸기부터 시뮬레이션 만들기, 인터넷에 올리기까지 차례로 알려 줘요.',
          '@code',
          'https://jyj-ai-lab.vercel.app/',
          ['바이브 코딩', 'Codex'],
          ['「교사를 위한 AI 자료 제작 가이드」를 열어요.', '1번부터 하나만 따라 해요.', '되면 다음 번호로 가요.'],
          '',
          1
        ],
        [
          '공문 한 장으로 배우는 AI',
          '해누리중 조승재 선생님',
          '공문 읽기부터 일정, 안내문까지 AI에게 맡기는 연수 자료예요.',
          '@mail',
          'https://scienceisjo.github.io/growing-teachers/ai-work/',
          ['연수 자료 공개'],
          ['「읽고 알리기」부터 봐요.', '연습 공문으로 먼저 해 봐요.', '이름과 번호를 지운 공문으로 해 봐요.'],
          '',
          1
        ],
        [
          '배움누리터',
          '전국 교원 연수',
          '이수 시간이 인정되는 연수를 찾고 신청해요.',
          '@cap',
          'https://learning.neti.go.kr/',
          ['로그인', '선생님'],
          ['「연수신청」을 눌러요.', 'AI나 디지털로 찾아요.', '신청 기간을 달력에 적어요.'],
          '',
          1
        ],
        [
          '전남교육연수포털',
          '전남 교원 연수',
          '전남 선생님이 듣는 연수를 모아 보여 줘요.',
          '@cap',
          'https://www.jnstudy.kr/',
          ['로그인', '전남'],
          ['「과정안내&신청」을 눌러요.', '「마이크로러닝」은 짧게 들을 수 있어요.', '끝나면 이수증을 받아요.'],
          '',
          1
        ]
      ]
    ]
  ];
  const INK = '#16233A';
  const G = {
    pad:
      '<rect x="62" y="70" width="276" height="118" rx="54" fill="#fff"/><path d="M118 104v50M93 129h50" stroke="' +
      INK +
      '" stroke-width="15" stroke-linecap="round"/><circle cx="258" cy="146" r="15" fill="#7DB4F2"/><circle cx="292" cy="112" r="15" fill="#F39F8E"/><path d="M182 129h36" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/><path d="M200 70V44h52" fill="none" stroke="' +
      INK +
      '" stroke-width="6" stroke-linecap="round"/>',
    num: '<rect x="70" y="60" width="76" height="76" rx="18" fill="#fff"/><rect x="162" y="60" width="76" height="76" rx="18" fill="#7DB4F2"/><rect x="254" y="60" width="76" height="76" rx="18" fill="#fff"/><text x="108" y="115" class="gt">3</text><path d="M184 98h32M200 82v32" stroke="#fff" stroke-width="9" stroke-linecap="round"/><text x="292" y="115" class="gt">4</text><rect x="110" y="164" width="180" height="20" rx="10" fill="#fff"/><rect x="110" y="164" width="118" height="20" rx="10" fill="#30A46C"/>',
    graph:
      '<rect x="60" y="30" width="280" height="180" rx="18" fill="#fff"/><path d="M60 150h280M200 30v180" stroke="#CBD5E1" stroke-width="3"/><path d="M110 40q90 220 180 0" fill="none" stroke="#1568D2" stroke-width="8" stroke-linecap="round"/><circle cx="200" cy="150" r="13" fill="#F6CF55" stroke="' +
      INK +
      '" stroke-width="4"/><circle cx="265" cy="88" r="13" fill="#F39F8E" stroke="' +
      INK +
      '" stroke-width="4"/>',
    bars:
      '<rect x="50" y="30" width="300" height="180" rx="18" fill="#fff"/><g class="gb"><rect x="86" y="120" width="42" height="66" rx="8" fill="#7DB4F2"/><rect x="146" y="88" width="42" height="98" rx="8" fill="#F6CF55"/><rect x="206" y="62" width="42" height="124" rx="8" fill="#30A46C"/><rect x="266" y="104" width="42" height="82" rx="8" fill="#F39F8E"/></g><path d="M74 188h252" stroke="' +
      INK +
      '" stroke-width="4" stroke-linecap="round"/>',
    book:
      '<path d="M200 66q-54-28-124-14v132q70-14 124 14 54-28 124-14V52q-70-14-124 14z" fill="#fff"/><path d="M200 66v132" stroke="#CBD5E1" stroke-width="4"/><path d="M98 84q42-6 78 8M98 114q42-6 78 8M98 144q42-6 78 8" stroke="#7DB4F2" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="226" y="86" width="74" height="56" rx="8" fill="#F6CF55"/><path d="M254 100l20 14-20 14z" fill="' +
      INK +
      '"/>',
    doc:
      '<rect x="118" y="24" width="150" height="196" rx="14" fill="#fff"/><path d="M142 60h70M142 90h102M142 112h102" stroke="#94A3B8" stroke-width="8" stroke-linecap="round"/><rect x="142" y="134" width="102" height="60" rx="6" fill="none" stroke="#7DB4F2" stroke-width="5"/><path d="M142 164h102M193 134v60" stroke="#7DB4F2" stroke-width="5"/><path d="M296 70l22 22-76 76-30 8 8-30z" fill="#F6CF55" stroke="' +
      INK +
      '" stroke-width="4" stroke-linejoin="round"/>',
    home: '<path d="M80 120L200 34l120 86v84a12 12 0 0 1-12 12H92a12 12 0 0 1-12-12z" fill="#fff"/><path d="M66 128L200 32l134 96" fill="none" stroke="#F39F8E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><rect x="112" y="134" width="50" height="50" rx="12" fill="#7DB4F2"/><rect x="175" y="134" width="50" height="50" rx="12" fill="#F6CF55"/><rect x="238" y="134" width="50" height="50" rx="12" fill="#86CF93"/>',
    code:
      '<rect x="52" y="34" width="296" height="176" rx="18" fill="' +
      INK +
      '"/><circle cx="78" cy="58" r="6" fill="#F39F8E"/><circle cx="98" cy="58" r="6" fill="#F6CF55"/><circle cx="118" cy="58" r="6" fill="#86CF93"/><path d="M82 92h64M160 92h42M98 120h90M98 148h52" stroke="#7DB4F2" stroke-width="9" stroke-linecap="round"/><path d="M166 148h34M82 176h30" stroke="#F6CF55" stroke-width="9" stroke-linecap="round"/><circle cx="282" cy="132" r="42" fill="#fff"/><path d="M270 112l32 20-32 20z" fill="#1568D2"/>',
    mail:
      '<rect x="54" y="60" width="150" height="118" rx="14" fill="#fff"/><path d="M58 70l71 58 71-58" fill="none" stroke="#94A3B8" stroke-width="7" stroke-linejoin="round"/><path d="M218 118h34M240 102l16 16-16 16" stroke="' +
      INK +
      '" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="270" y="58" width="84" height="122" rx="12" fill="#fff"/><path d="M286 88l7 7 12-14M286 118l7 7 12-14M286 148l7 7 12-14" stroke="#30A46C" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M316 90h24M316 120h24M316 150h24" stroke="#CBD5E1" stroke-width="6" stroke-linecap="round"/>',
    cap:
      '<path d="M200 46l134 54-134 54L66 100z" fill="' +
      INK +
      '"/><path d="M122 126v46q78 44 156 0v-46l-78 32z" fill="#7DB4F2"/><path d="M322 104v62" stroke="#F6CF55" stroke-width="8" stroke-linecap="round"/><circle cx="322" cy="176" r="12" fill="#F6CF55"/>'
  };
  const pic = (k, c) =>
    k[0] === '@'
      ? '<span class="sp ' + c + '"><svg viewBox="0 0 400 240" aria-hidden="true">' + G[k.slice(1)] + '</svg></span>'
      : '<span class="sp ' +
        c +
        ' ph"><img src="assets/sites/' +
        k +
        '.webp" alt="" width="500" height="300" loading="lazy" decoding="async"></span>';
  const name = (id) => {
    const x = M.ALL.find((y) => y.id === id);
    return x ? x.name : '';
  };
  $('#side').innerHTML = S.map(
    (s, i) =>
      '<a href="#' +
      s[0] +
      '"' +
      (i ? '' : ' aria-current="true"') +
      '><i class="' +
      s[3] +
      '"></i>' +
      s[1] +
      '<small>' +
      s[4].length +
      '</small></a>'
  ).join('');
  $('#secs').innerHTML = S.map(
    (s) =>
      '<section class="ss" id="' +
      s[0] +
      '"><h2>' +
      s[1] +
      '</h2><p class="when">' +
      s[2] +
      '</p><ul class="sts n' +
      s[4].length +
      '">' +
      s[4]
        .map(
          (x) =>
            '<li>' +
            pic(x[3], s[3]) +
            '<div class="sb"><h3>' +
            x[0] +
            '</h3><p class="by">' +
            x[1] +
            '</p><p class="ln2">' +
            x[2] +
            '</p><p class="tg">' +
            x[5].map((t) => '<span>' + t + '</span>').join('') +
            '</p>' +
            '<details><summary>이렇게 써요</summary><ol>' +
            x[6].map((t) => '<li>' + U.esc(t) + '</li>').join('') +
            '</ol>' +
            (x[8] ? '' : '<p class="un">이번에는 다시 열어 보지 못했어요. 화면이 설명과 다를 수 있어요.</p>') +
            '</details>' +
            '<p class="sgo"><a class="go2" href="' +
            U.esc(x[4]) +
            '" target="_blank" rel="noopener" aria-label="열어 보기, ' +
            x[0] +
            ' 새 창">열어 보기</a>' +
            (x[7] ? '<a class="mlink" href="recipe.html#' + x[7] + '">비슷한 ' + name(x[7]) + ' 만들기</a>' : '') +
            '</p></div></li>'
        )
        .join('') +
      '</ul></section>'
  ).join('');
  $('#seen').textContent = SEEN + '에 직접 열어서 확인했어요. 확인하지 못한 곳은 「이렇게 써요」 안에 적어 두었어요.';
  /* 지금 보고 있는 구역을 옆 목록에 표시 */
  const links = Array.prototype.slice.call($('#side').children),
    secs = links.map((a) => document.getElementById(a.hash.slice(1)));
  function mark() {
    let k = 0;
    secs.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.35) k = i;
    });
    if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) k = secs.length - 1;
    links.forEach((a, i) => {
      if (i === k) {
        if (!a.hasAttribute('aria-current')) {
          a.setAttribute('aria-current', 'true');
          const p = a.parentNode;
          if (p.scrollWidth > p.clientWidth) p.scrollTo({ left: a.offsetLeft - 16 });
        }
      } else a.removeAttribute('aria-current');
    });
  }
  let tick = 0;
  addEventListener(
    'scroll',
    () => {
      if (!tick)
        tick = requestAnimationFrame(() => {
          tick = 0;
          mark();
        });
    },
    { passive: true }
  );
  mark();
  if (location.hash) {
    const t = document.getElementById(location.hash.slice(1));
    if (t) t.scrollIntoView();
  }
})();
