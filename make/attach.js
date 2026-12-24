/* make/attach.js — 시작하기: 문장 하나를 붙여 넣으면 AI가 내려받기, 설치, 설정을 스스로 한다.
   메뉴 이름은 2026-12-23 공식 도움말 기준. 화면은 단순하게 다시 그린 그림이다. */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$,
    cp = U.cp;
  const a = (u, t) => '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>';
  const chat = (h) => '<div class="ch">' + h + '</div>',
    ai = (t) => '<p class="ai2">' + t + '</p>',
    inb = '<span class="in hot">https://github.com/zln02/teacher-studio 를 내려받아 START.md대로 준비해 줘…</span>';
  const big = (l, t, s) =>
    '<div class="big2">' +
    U.logo(l).replace('28" height="28', '64" height="64') +
    '<b>' +
    t +
    '</b>' +
    (s || '') +
    '</div>';
  const done =
    '<div class="ck"><p>도구를 내려받았어요</p><p>내 컴퓨터에 맞게 준비했어요</p><p>빠진 것이 없는지 확인했어요</p></div>';
  const OK = (n) => [
    '「준비됐어요」가 나오면 끝이에요.',
    '내려받기, 설치, 검사를 AI가 차례로 해요. 선생님은 기다리기만 하면 돼요.',
    [n, 0, chat(done + ai('준비됐어요! 무엇을 만들까요?'))],
    '<p class="ln">중간에 <b>허락</b>을 물으면 읽어 보고 눌러 주세요. 인터넷에서 도구를 내려받아야 하기 때문이에요.</p>'
  ];
  const PASTE = (n) => [
    '이 문장을 붙여 넣고 보내요.',
    '주소만 알려 주면 AI가 설명서를 읽고 스스로 따라 해요.',
    [n, 0, chat(inb)],
    cp(M.FIRST, '문장 복사')
  ];
  const R = {
    claude: [
      [
        'claude.ai를 열고 로그인해요.',
        '무료로 쓸 수 있어요. 컴퓨터에 설치할 것이 없어요.',
        ['claude.ai*', 0, big('claude', 'Claude')],
        '<p class="ln">' + a('https://claude.ai', 'claude.ai 열기') + '</p>'
      ],
      PASTE('Claude'),
      OK('Claude')
    ],
    gpt: [
      [
        'ChatGPT 컴퓨터용 앱에서 Codex를 눌러요.',
        'Codex는 파일을 직접 만들 수 있는 ChatGPT예요. 보통 대화 화면은 글만 써 줘요.',
        ['ChatGPT', ['새 대화', '찾기', 'Codex*'], big('codex', 'Codex')],
        '<p class="ln">앱이 없으면 ' +
          a('https://chatgpt.com/codex/', '여기에서 받아요') +
          '. Windows와 Mac에서 돼요.</p>'
      ],
      [
        '새 폴더를 하나 골라요.',
        '만든 파일이 이 폴더에 모여요. 바탕화면에 「교사 스튜디오」 폴더를 만들어 두면 찾기 쉬워요.',
        [
          'Codex',
          0,
          '<div class="pn2"><b>폴더 열기</b><span class="it">바탕화면</span><span class="it hot">교사 스튜디오</span></div>'
        ],
        ''
      ],
      PASTE('Codex'),
      OK('Codex')
    ],
    google: [
      [
        'Gemini를 열고 로그인해요.',
        '구글 계정이 있으면 바로 쓸 수 있어요. 준비 문장은 필요 없어요.',
        ['gemini.google.com*', 0, big('gemini', 'Gemini')],
        '<p class="ln">' + a('https://gemini.google.com/app', 'Gemini 열기') + '</p>'
      ],
      [
        '「＋」를 누르고 「Canvas」를 골라요.',
        'Canvas를 켜야 글이 아니라 눌러 볼 수 있는 화면을 만들어 줘요.',
        [
          'Gemini',
          0,
          '<div class="pn2"><b>＋</b><span class="it">파일 업로드</span><span class="it">이미지 만들기</span><span class="it hot">Canvas</span></div>'
        ],
        '<p class="ln">「＋」는 글 쓰는 칸 왼쪽에 있어요.</p>'
      ],
      [
        '만들 것을 고르고 「Gemini」를 눌러 문장을 복사해요.',
        'Gemini는 교사 스튜디오를 내려받지 못해요. 그래서 꼭 지킬 것을 문장에 함께 적어 드려요.',
        ['Gemini', 0, chat('<span class="in hot">중2 과학 빛과 파동 퀴즈쇼 만들어 줘. HTML 파일 하나로…</span>')],
        '<p class="ln">미리 시험한 틀과 자동 검사가 없으니 정답은 선생님이 꼭 풀어 보세요.</p>'
      ]
    ],
    dev: [
      [
        'Claude Code나 Codex CLI를 열어요.',
        '둘 다 명령창에서 써요. 이미 있으면 다음으로 넘어가요.',
        [
          '터미널',
          0,
          '<div class="tm2"><p>$ curl -fsSL https://claude.ai/install.sh | bash</p><p class="hot">$ curl -fsSL https://chatgpt.com/codex/install.sh | sh</p></div>'
        ],
        cp('curl -fsSL https://claude.ai/install.sh | bash') +
          cp('curl -fsSL https://chatgpt.com/codex/install.sh | sh') +
          '<p class="ln">Windows는 ' +
          a('https://claude.com/product/claude-code', 'Claude Code') +
          '와 ' +
          a('https://learn.chatgpt.com/codex/cli', 'Codex') +
          ' 안내를 보세요.</p>'
      ],
      [
        '같은 문장을 붙이거나 직접 설치해요.',
        'start.py가 쓰는 곳을 알아내서 스킬 8개를 ~/.claude/skills나 ~/.agents/skills에 넣어요.',
        [
          '터미널',
          0,
          '<div class="tm2"><p>$ git clone --depth 1 ... teacher-studio</p><p class="hot">$ python3 scripts/start.py</p></div>'
        ],
        cp('git clone --depth 1 ' + M.REPO + '.git && cd teacher-studio && python3 scripts/start.py') +
          '<p class="ln">Claude Code 플러그인으로 넣을 때</p>' +
          cp('/plugin install teacher-studio --marketplace zln02/teacher-studio')
      ],
      [
        '모델을 나눠 써요.',
        'opusplan은 계획을 Opus가, 만들기를 Sonnet이 맡아 사용량을 아껴요. Codex는 보통 Sol, 어려운 일은 Astra예요.',
        ['Claude Code', 0, '<div class="tm2"><p class="hot">&gt; /model opusplan</p></div>'],
        cp('/model opusplan') + cp('claude --fallback-model sonnet,haiku')
      ],
      [
        '검사 결과를 읽어요.',
        '만들 때마다 글자 겹침, 오프라인 실행, 개인정보 칸을 검사해서 READY, PARTIAL, NOT READY로 알려 줘요.',
        ['터미널', 0, '<div class="tm2"><p>&gt; 퀴즈쇼 만들어 줘</p><p class="hot">READY quiz.html</p></div>'],
        '<p class="ln">자동 시험은 저장소의 <code>tools/test_*.py</code>에 있어요.</p>'
      ]
    ]
  };
  const T = [
    ['claude', 'claude', 'Claude', '무료로 바로'],
    ['gpt', 'openai', 'ChatGPT', 'Codex 앱에서'],
    ['google', 'gemini', 'Gemini', '준비 없이'],
    ['dev', 'github', '개발자', '명령창에서']
  ];
  $('#one').innerHTML =
    '<p id="oneT">' +
    U.esc(M.FIRST) +
    '</p><button type="button" class="go" data-text="' +
    encodeURIComponent(M.FIRST) +
    '">이 문장 복사하기</button>';
  function draw(k) {
    $('#picks').innerHTML = T.map(
      (t) =>
        '<button type="button" data-v="' +
        t[0] +
        '" aria-pressed="' +
        (t[0] === k) +
        '">' +
        U.logo(t[1]) +
        '<b>' +
        t[2] +
        '</b><small>' +
        t[3] +
        '</small></button>'
    ).join('');
    U.wizard($('#wiz'), R[k], '<a class="go" id="fin" href="index.html#things-h">만들 것 고르러 가기</a>');
  }
  $('#picks').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      draw(b.dataset.v);
      $('[data-v="' + b.dataset.v + '"]').focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.id === 'fin') U.ready(true);
  });
  draw('claude');
  const ua = navigator.userAgent,
    os = /Android/.test(ua)
      ? '안드로이드'
      : /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)
        ? '아이폰이나 아이패드'
        : /Windows/.test(ua)
          ? 'Windows'
          : /CrOS/.test(ua)
            ? '크롬북'
            : /Mac/.test(ua)
              ? 'Mac'
              : '';
  if (os) {
    const o = $('#osn');
    o.hidden = false;
    o.textContent =
      '지금 쓰는 기기는 ' +
      os +
      '예요. ' +
      (/^(Windows|Mac)$/.test(os)
        ? 'Claude와 Codex를 모두 쓸 수 있어요.'
        : 'claude.ai 화면으로 만들 수 있어요. Codex 앱은 Windows나 Mac에서 써요.');
  }
})();
