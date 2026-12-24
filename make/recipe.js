/* make/recipe.js — 만드는 법 한 장. 주소 뒤 #quiz 처럼 붙는 이름으로 고른다. */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$,
    root = $('#recipe');
  const KEY = {
    y: '누가 쓰나요',
    b: '무엇을 배우나요',
    g: '어떻게 하나요',
    p: '어떤 분위기인가요',
    o: '어디에서 쓰나요'
  };
  let x,
    val,
    on,
    who = 'claude';
  try {
    who = localStorage.getItem('noan-ai') || who;
  } catch (e) {
    /* 저장이 막혀도 괜찮다 */
  }
  if (!M.AIS.some((a) => a[0] === who)) who = 'claude';
  const kit = () => who === 'claude' || who === 'gpt';
  const paste = () => (kit() ? U.full(text(), $('#fst').checked) : text() + M.PLAIN(x.task));
  const WHERE = {
    claude: '<a href="https://claude.ai" target="_blank" rel="noopener">claude.ai</a>를 열고 대화창에 붙여 넣어요.',
    gpt: 'ChatGPT 컴퓨터용 앱에서 <b>Codex</b>를 열고 붙여 넣어요. <a href="attach.html">Codex 여는 법</a>',
    gemini:
      '<a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a>에서 <b>Canvas</b>를 켜고 붙여 넣어요. 아래에 순서가 있어요.',
    other: '쓰는 AI의 대화창에 붙여 넣어요. 아래에 순서가 있어요.'
  };
  function pick() {
    $('#ais').innerHTML = M.AIS.map(
      (a) =>
        '<button type="button" data-ai="' +
        a[0] +
        '" aria-pressed="' +
        (a[0] === who) +
        '">' +
        (a[1] ? U.logo(a[1]) : '<span class="etc" aria-hidden="true">···</span>') +
        a[2] +
        '</button>'
    ).join('');
    $('.fst').hidden = !kit();
    $('#nx').innerHTML = WHERE[who];
  }
  const text = () => x.ask.map((p, i) => (typeof p === 'string' ? p : val[i])).join('');
  function sentence() {
    $('#say').innerHTML = x.ask
      .map((p, i) =>
        typeof p === 'string'
          ? U.esc(p)
          : '<button type="button" class="bk ' +
            p[0] +
            (i === on ? ' on' : '') +
            '" data-b="' +
            i +
            '" aria-expanded="' +
            (i === on) +
            '">' +
            U.esc(val[i]) +
            '</button>'
      )
      .join('');
    const p = x.ask[on];
    $('#opts').className = 'bo ' + p[0];
    $('#opts').innerHTML =
      '<p>' +
      (p[0] === 'b' && x.cat === 'tool'
        ? '무엇에 쓰나요'
        : (p[0] === 'b' && x.id === 's-festival') || (x.id === 'm-festival' && p[0] === 'b')
          ? '어떤 행사인가요'
          : KEY[p[0]]) +
      '</p><div>' +
      p[2]
        .map(
          (o) =>
            '<button type="button" data-o="' +
            U.esc(o) +
            '" aria-pressed="' +
            (o === val[on]) +
            '">' +
            U.esc(o) +
            '</button>'
        )
        .join('') +
      '</div><label>직접 쓰기<input id="own" maxlength="40" autocomplete="off" value="' +
      (p[2].indexOf(val[on]) < 0 ? U.esc(val[on]) : '') +
      '" placeholder="' +
      U.esc(p[2][0]) +
      '"></label>';
  }
  const planLine = (t, b) => {
    const heavy = M.TASKS[t][1];
    return [
      [
        'Claude 무료',
        b === 1
          ? '잘 돼요. 하나씩 천천히 만들어요.'
          : heavy > 2
            ? '만들 수는 있지만 중간에 쉬어야 할 수 있어요.'
            : '돼요. 여러 번 고치면 쉬어야 할 수 있어요.',
        b === 1 ? 'ok' : 'so'
      ],
      ['Claude Pro부터', '고치고 또 고쳐도 넉넉한 편이에요.', 'ok'],
      [
        'ChatGPT 무료, Go',
        b === 1 ? '작은 로봇만 있어요. 미리 만든 틀로 해 봐요.' : '작은 로봇만 있어서 어려울 수 있어요.',
        b === 1 ? 'so' : 'no'
      ],
      [
        'ChatGPT Plus부터',
        x.task === 'slides'
          ? '돼요. 다만 슬라이드는 그냥 ChatGPT가 더 나을 때도 있었어요.'
          : '잘 돼요. 보통 로봇 Sol을 골라요.',
        x.task === 'slides' ? 'so' : 'ok'
      ]
    ];
  };
  const FACE = {
    ok: ['잘 돼요', '<path d="M8 14q4 4 8 0"/>'],
    so: ['돼요', '<path d="M8.500 15h7"/>'],
    no: ['어려워요', '<path d="M8 16q4-4 8 0"/>']
  };
  const face = (k) =>
    '<svg class="fc ' +
    k +
    '" viewBox="0 0 24 24" role="img" aria-label="' +
    FACE[k][0] +
    '"><circle cx="12" cy="12" r="10.500"/><path d="M8.500 9v1.500M15.500 9v1.500"/>' +
    FACE[k][1] +
    '</svg>';
  function making() {
    const t = M.TASKS[x.task],
      B = x.bot;
    val = x.ask.map((p) => (typeof p === 'string' ? '' : p[2][0]));
    on = x.ask.findIndex((p) => typeof p !== 'string');
    root.innerHTML =
      U.back('index.html#things-h') +
      '<h1>' +
      x.name +
      ' 만들기</h1><p class="lead">' +
      x.line +
      '</p>' +
      '<div class="rc"><div class="rv"><div class="screen">' +
      U.vid(x.id) +
      '</div><a class="go2" href="make/demo/' +
      x.id +
      '.html">직접 해 보기</a><p class="eg">교사 스튜디오로 만든 실제 화면이에요.</p></div>' +
      '<div class="rs"><h2>색칠된 곳만 바꿔요</h2><p class="hint2">색칠된 말을 누르면 바꿀 말이 나와요.</p><p id="say" class="say2" aria-live="polite"></p><div id="opts"></div><p class="aiq" id="aiq">어떤 AI에게 부탁할까요?</p><div class="ais" id="ais" role="group" aria-labelledby="aiq"></div><label class="fst"><input type="checkbox" id="fst"' +
      (U.ready() ? '' : ' checked') +
      '><span><b>이 AI에서 처음이에요</b>준비해 달라는 말을 문장 앞에 붙여 드려요.</span></label><button type="button" class="go" id="cpy">문장 복사하기</button><p class="nx" id="nx"></p></div></div>' +
      '<section class="sec" id="talk"><h2>따라 해 봐요</h2><p class="hint2" id="tkh"></p><div id="tw"></div></section>' +
      '<section class="sec who"><h2>어떤 로봇에게 맡길까요?</h2><div class="wg"><div class="wb1">' +
      U.bot(B) +
      '<div><b>' +
      U.BOTS[B] +
      (B === 1 ? '도 할 수 있어요' : '부터 맡겨요') +
      '</b><p>' +
      (B === 1 && x.task === 'game' ? '미리 만들어 둔 틀에 문제만 넣기 때문이에요.' : t[5]) +
      '</p><p class="nm">' +
      (B === 1
        ? U.logo('claude') + 'Haiku ' + U.logo('openai') + 'Luna'
        : U.logo('claude') + 'Sonnet ' + U.logo('openai') + 'Sol') +
      '</p></div></div>' +
      '<div class="wb2"><b>배터리는 이만큼 써요</b>' +
      U.bat(t[1]) +
      (t[2]
        ? '<p>같은 종류를 만들 때 토큰을 약 ' +
          t[2] +
          '만 개 썼고 ' +
          t[4] +
          ' 걸렸어요. 토큰은 AI가 읽고 쓰는 글자 조각이에요. 대부분은 같은 안내를 다시 읽는 데 쓰여요.</p>'
        : '<p>아직 정확히 재지 않은 어림이에요. 다른 자료와 견주어 정했어요.</p>') +
      '</div></div>' +
      '<ul class="pls">' +
      planLine(x.task, B)
        .map(
          (p) =>
            '<li>' +
            face(p[2]) +
            U.logo(/^Claude/.test(p[0]) ? 'claude' : 'openai') +
            '<b>' +
            p[0] +
            '</b><span>' +
            p[1] +
            '</span></li>'
        )
        .join('') +
      '</ul><p class="eg">요금제별 판단은 공식 안내와 우리가 잰 사용량으로 어림했어요. 무료 계정으로 끝까지 해 본 것은 아니에요.</p><a class="mlink" href="plans.html">요금과 로봇 자세히 보기</a></section>' +
      '<section class="sec"><h2>속은 이렇게 생겼어요</h2><div class="ins"><div class="lgs">' +
      ['html5', 'javascript', 'googlechrome'].map((n) => U.logo(n)).join('') +
      '</div><p>웹 언어인 <b>HTML, CSS, JavaScript</b>로 만들어요. 그림, 글꼴, 소리가 파일 하나에 다 들어가서 약 ' +
      M.SIZE[x.id] +
      'KB예요. ' +
      (x.task === 'game' || x.task === 'webapp'
        ? 'C++이나 파이썬으로도 만들 수 있어요.'
        : '크롬만 있으면 어디서나 열려요.') +
      '</p><a class="go2" href="code.html">다른 언어로 만들기</a></div></section>' +
      '<section class="sec"><h2>마음에 안 들면 이렇게 말해요</h2><p class="hint2">한 번에 하나씩 말하면 AI가 덜 헷갈려요.</p><div class="fx">' +
      x.fix.map((f) => U.cp(f)).join('') +
      '</div></section>' +
      '<section class="sec"><h2>받은 파일은 이렇게 써요</h2><ol class="op3"><li>' +
      U.scene('laptop', x.id) +
      '<b>두 번 눌러 열어요</b><span>크롬에서 열리고 인터넷이 없어도 돼요.</span></li><li>' +
      U.scene('classroom', x.id) +
      '<b>F11을 눌러 크게 봐요</b><span>칠판에서는 네모 모양 단추를 눌러요.</span></li><li>' +
      U.scene('tablet', x.id) +
      '<b>학생에게 나눠 줘요</b><span>받은 사람은 AI가 필요 없어요.</span></li></ol><a class="go2 shl" href="share.html">학생에게 나눠 주는 방법 보기</a><p class="stop"><b>꼭 확인</b><span>정답은 AI가 쓴 초안이에요. 수업 전에 선생님이 먼저 풀어 보세요. 학생 이름과 사진은 넣지 않아요.</span></p></section>' +
      more();
    sentence();
    pick();
    talk();
  }
  /* 하네스가 실제로 하는 말: coach.py(사용량 안내), direction.py(질문), deliver.py(받는 방법) */
  const me = (t, h) => '<p class="me2' + (h ? ' hot' : '') + '">' + U.esc(t) + '</p>',
    ai = (t) => '<p class="ai2">' + t + '</p>';
  const CHECK = {
    game: ['글자가 겹치지 않아요', '정답 자리가 골고루 섞였어요', '인터넷 없이 열려요'],
    tool: ['글자가 크게 보여요', '이름 대신 번호를 써요', '인터넷 없이 열려요'],
    slides: ['글자가 넘치지 않아요', '한 장에 한 가지만 말해요', '빈칸이 남지 않았어요'],
    motion: ['글을 읽을 시간이 충분해요', '글자가 겹치지 않아요', '끝까지 재생돼요'],
    webapp: ['단추가 모두 눌려요', '계산이 맞아요', '인터넷 없이 열려요']
  };
  function plain() {
    const g = who === 'gemini',
      full = text() + M.PLAIN(x.task),
      n = g ? 'Gemini' : 'AI 대화',
      W = (h) => [n, 0, '<div class="ch">' + h + '</div>'];
    $('#tkh').textContent = g
      ? 'Gemini 화면에서 하는 순서예요. 2026년 12월 24일에 퀴즈쇼를 실제로 만들어 확인했어요.'
      : '글을 써 주는 AI라면 거의 이렇게 할 수 있어요. AI마다 단추 이름이 조금 달라요.';
    const see = [
      '열어서 처음부터 끝까지 해 봐요.',
      '이 길에는 미리 시험한 틀과 자동 검사가 없어요. 그래서 정답과 글자 크기를 선생님이 꼭 봐야 해요.',
      W('<div class="ck"><p>정답이 모두 맞나요?</p><p>글자가 겹치지 않나요?</p><p>단추가 모두 눌리나요?</p></div>'),
      '<p class="ln">자동 검사까지 맡기려면 위에서 <b>Claude</b>나 <b>ChatGPT</b>를 골라요.</p>'
    ];
    const fix = ['고칠 곳을 말해요.', '한 번에 하나씩 말하면 덜 헷갈려요.', W(me(x.fix[0], 1)), U.cp(x.fix[0])];
    const S = g
      ? [
          [
            'Gemini를 열고 로그인해요.',
            '구글 계정이 있으면 바로 쓸 수 있어요.',
            [
              'gemini.google.com*',
              0,
              '<div class="big2">' +
                U.logo('gemini').replace('28" height="28', '64" height="64') +
                '<b>Gemini</b></div>'
            ],
            '<p class="ln"><a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini 열기</a></p>'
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
            '문장을 붙여 넣고 보내요.',
            '틀이 없는 대신 꼭 지킬 것을 문장에 함께 적었어요.',
            W('<span class="in hot">' + U.esc(full) + '</span>'),
            U.cp(full, '문장 복사')
          ],
          see,
          fix,
          [
            '「내보내기」, 「코드 다운로드」를 차례로 눌러요.',
            '파일로 받아 두면 다음에도 다시 쓸 수 있어요.',
            [
              'Gemini',
              0,
              '<div class="pn2"><b>내보내기</b><span class="it">Google Sites</span><span class="it hot">코드 다운로드</span></div>'
            ],
            '<p class="ln">받은 파일을 두 번 누르면 크롬에서 열려요.</p>'
          ]
        ]
      : [
          [
            '문장을 붙여 넣고 보내요.',
            '틀이 없는 대신 꼭 지킬 것을 문장에 함께 적었어요.',
            W('<span class="in hot">' + U.esc(full) + '</span>'),
            U.cp(full, '문장 복사')
          ],
          [
            '파일을 받거나 코드를 복사해요.',
            '파일로 주는 AI도 있고, 긴 글자(코드)로 주는 AI도 있어요. 코드는 컴퓨터가 읽는 설명서예요.',
            W(
              '<div class="tm2"><p>&lt;!DOCTYPE html&gt;</p><p>&lt;html lang="ko"&gt; ...</p><p class="hot">코드 복사</p></div>'
            ),
            '<p class="ln">코드가 중간에 끊기면 이렇게 말해요.</p>' +
              U.cp('코드가 중간에 끊겼어. 끊긴 곳부터 끝까지 이어서 써 줘.')
          ],
          [
            '메모장에 붙이고 이름 끝을 .html로 저장해요.',
            '이름 끝이 .html이어야 크롬이 화면으로 열어 줘요.',
            [
              '메모장',
              0,
              '<div class="pn2"><b>다른 이름으로 저장</b><span class="it hot">수업게임.html</span><span class="it">파일 형식: 모든 파일</span><span class="it">인코딩: UTF-8</span></div>'
            ],
            '<p class="ln">파일로 받았다면 이 단계는 건너뛰어요.</p>'
          ],
          see,
          fix
        ];
    U.wizard(
      $('#tw'),
      S,
      '<a class="go2" href="safe.html">주기 전에 확인하기</a><a class="go" href="share.html">나눠 주는 방법 보기</a>'
    );
  }
  function talk() {
    if (!kit()) return plain();
    $('#tkh').textContent =
      '교사 스튜디오를 쓰는 ' +
      (who === 'gpt' ? 'Codex' : 'Claude') +
      '와 주고받는 말이에요. 말투는 조금 다를 수 있어요.';
    const t = M.TASKS[x.task],
      q = M.ASKS[x.id],
      full = text(),
      sq = '■'.repeat(t[1]) + '□'.repeat(5 - t[1]);
    const W = (h) => [who === 'gpt' ? 'Codex' : 'Claude', 0, '<div class="ch">' + h + '</div>'];
    const first = $('#fst').checked;
    const S = [
      [
        '문장을 붙여 넣고 보내요.',
        '무엇을, 누가, 어디에서 쓰는지 한 번에 말하면 AI가 덜 물어봐요.',
        W('<span class="in hot">' + U.esc(full) + '</span>'),
        U.cp(U.full(full, first), '문장 복사')
      ]
    ].concat(
      first
        ? [
            [
              'AI가 도구를 내려받고 준비해요.',
              '교사 스튜디오라는 도구 가방을 스스로 가져와요. 선생님은 설치할 것이 없어요.',
              W(
                '<div class="ck"><p>도구를 내려받았어요</p><p>내 컴퓨터에 맞게 준비했어요</p><p>빠진 것이 없는지 확인했어요</p></div>'
              ),
              '<p class="ln">허락을 물으면 읽어 보고 눌러 주세요. 다음부터는 이 단계가 빨라지거나 없어져요.</p>',
              '무엇을 하나요?'
            ]
          ]
        : [],
      [
        [
          '처음 한 번은 요금제를 물어봐요.',
          'AI는 내 계정을 볼 수 없어서 물어봐요. 한 번 답하면 기억하고, 그만큼 알맞은 모델을 알려 줘요.',
          W(
            ai('사용량: ' + sq + '<br>요금제를 알려 주시면 더 정확해요. 저는 계정을 볼 수 없어서 여쭤봐요.') +
              me('무료', 1)
          ),
          '<p class="ln">「무료」, 「Pro」, 「Max」처럼 짧게 답해요. 몰라도 「몰라」라고 하면 계속 만들어요.</p>'
        ]
      ]
    );
    if (q)
      S.push([
        '모르는 것만 물어봐요.',
        '이 답에 따라 결과가 달라지기 때문이에요. 잘 모르겠으면 「네」라고만 해도 추천대로 만들어요.',
        W(
          ai(
            '바로 만들게요. ' +
              (q.length > 1 ? '두 가지만' : '하나만') +
              ' 알려 주세요.' +
              q.map((k, i) => '<br>' + '①②'[i] + ' ' + k[0] + ' <b>(추천: ' + k[1] + ')</b>').join('')
          ) + me('네', 1)
        ),
        U.cp('네')
      ]);
    S.push(
      [
        q ? '만들고 스스로 검사해요.' : '더 묻지 않고 바로 만들어요.',
        '틀린 곳을 선생님이 찾지 않아도 되게, 만든 뒤에 프로그램으로 한 번 더 살펴봐요. 문제가 있으면 고쳐서 다시 만들어요.',
        W('<div class="ck">' + CHECK[x.task].map((c) => '<p>' + c + '</p>').join('') + '</div>'),
        t[4]
          ? '<p class="ln">비슷한 것을 만들 때 ' + t[4] + ' 걸렸어요. 화면을 닫지 말고 기다려요.</p>'
          : '<p class="ln">화면을 닫지 말고 기다려요.</p>',
        '무엇을 하나요?'
      ],
      [
        '어떻게 받을지 번호로 답해요.',
        '칠판에 띄울 때와 나눠 줄 때 필요한 파일이 달라요.',
        W(
          ai(
            '다 만들었어요! 어떻게 받으시겠어요? <b>(추천: TV·화면)</b><br>① TV·화면<br>② 단톡방·메신저<br>③ 학생 태블릿<br>④ 인쇄·PDF<br>⑤ 고쳐 쓸 파일'
          ) + me('1번', 1)
        ),
        U.cp('1번')
      ],
      [
        '파일을 열어 보고, 고칠 곳을 말해요.',
        '처음부터 다시 만들지 않고 그 부분만 바꿔서 빨라요.',
        W('<div class="rs2"><img src="make/video/' + x.id + '.webp" alt=""></div>' + me(x.fix[0], 1)),
        U.cp(x.fix[0])
      ]
    );
    U.wizard(
      $('#tw'),
      S,
      '<a class="go2" href="safe.html">주기 전에 확인하기</a><a class="go" href="share.html">나눠 주는 방법 보기</a>'
    );
  }
  function ready() {
    const pic = U.vid(x.id),
      gym = x.id === 'e-vote' || x.id === 'e-speech';
    root.innerHTML =
      U.back('index.html#things-h') +
      '<h1>' +
      x.name +
      '</h1><p class="lead">' +
      x.line +
      '</p><div class="rc"><div class="rv">' +
      (gym ? U.scene('gym', x.id) : '<div class="screen">' + pic + '</div>') +
      '<p class="eg">학교에서 쓰려고 만든 프로그램이에요. 화면 속 이름은 연습용이에요.</p></div><div class="rs">' +
      (x.words
        ? '<h2>글자를 바꿔요</h2><form id="wd"><label class="fl">윗줄<input id="w1" maxlength="24" value="2027학년도 노안중학교" autocomplete="off"></label><label class="fl">큰 제목<input id="w2" maxlength="18" value="학생자치회 임원 선거" autocomplete="off"></label><button class="go" type="submit">이 글자로 열기</button></form><p class="nx">연 화면에서도 아래 「글자 바꾸기」로 다시 고칠 수 있어요.</p>'
        : '<h2>새로 만들지 않아도 돼요</h2><p class="hint2">단추를 누르면 바로 열려요.</p><div class="acts"><a class="go" href="' +
          x.open +
          '">열어서 쓰기</a>' +
          (x.demo ? '<a class="go2" href="' + x.demo + '">' + x.demoT + '</a>' : '') +
          '</div>') +
      '</div></div><section class="sec"><h2>이 순서로 써요</h2><ol class="ev">' +
      x.st.map((s) => '<li><div><b>' + s[0] + '</b><p>' + s[1] + '</p></div></li>').join('') +
      '</ol></section>' +
      build() +
      (x.id === 'e-vote'
        ? '<p class="stop"><b>꼭 확인</b><span>선거 규칙과 결과 발표는 선거관리위원회와 담당 선생님이 정해요. 종이 투표지는 결과가 확정될 때까지 보관하세요.</span></p>'
        : '') +
      more();
    const f = $('#wd');
    if (f)
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        location.href =
          x.open + '?line=' + encodeURIComponent($('#w1').value) + '&title=' + encodeURIComponent($('#w2').value);
      });
  }
  function build() {
    const b = M.BUILD[x.id];
    if (!b) return '';
    return (
      '<section class="sec bld"><h2>직접 만들고 싶다면</h2><p class="hint2">한 번에 다 시키지 말고 한 단계씩 부탁해요. 한 단계가 끝날 때마다 눌러 보고 다음으로 가요.</p><div class="ins"><div class="lgs">' +
      b.logos.map((n) => U.logo(n)).join('') +
      '</div><dl>' +
      b.made.map((m) => '<div><dt>' + m[0] + '</dt><dd>' + m[1] + '</dd></div>').join('') +
      '</dl></div><ul class="ned">' +
      b.need.map((n) => '<li>' + n + '</li>').join('') +
      '</ul>' +
      '<ol class="bst">' +
      b.st
        .map(
          (s) =>
            '<li><div class="bh"><h3>' +
            s[0] +
            '</h3><div class="tm">' +
            U.bot(s[3]) +
            '<span>' +
            U.BOTS[s[3]] +
            ' <small>' +
            ['', 'Haiku, Luna', 'Sonnet, Sol', 'Opus, Astra'][s[3]] +
            '</small></span>' +
            U.bat(s[4]) +
            s[2].map((n) => U.logo(n)).join('') +
            '</div></div><p class="wy">' +
            s[5] +
            '</p>' +
            U.cp(s[1], '문장 복사') +
            '<p class="chk"><b>확인</b> ' +
            s[6] +
            '</p></li>'
        )
        .join('') +
      '</ol><p class="eg">모델과 배터리는 우리가 권하는 값이에요. 단계마다 새 대화를 열고 지금까지 만든 파일을 함께 주면 덜 헷갈려요.</p></section>'
    );
  }
  function more() {
    const L = M.ALL.filter((y) => y.cat === x.cat && y.id !== x.id).slice(0, 4);
    return (
      '<section class="sec"><h2>이런 것도 있어요</h2><div class="ths four">' +
      L.map(
        (y) =>
          '<a class="th" href="#' +
          y.id +
          '"><span class="tv">' +
          U.vid(y.id) +
          '</span><b>' +
          y.name +
          '</b><span class="tl">' +
          y.line +
          '</span></a>'
      ).join('') +
      '</div><p class="lk"><a class="mlink" href="sites.html">다른 선생님이 만든 것도 찾아보기</a></p></section>'
    );
  }
  function go() {
    x = M.ALL.find((y) => '#' + y.id === location.hash) || M.ITEMS[0];
    document.title = x.name + (x.cat === 'event' ? '' : ' 만들기') + ' | 노안중 AI';
    try {
      sessionStorage.setItem('noan-recipe', x.id);
    } catch (e) {
      /* 저장이 막혀도 괜찮다 */
    }
    (x.cat === 'event' ? ready : making)();
    U.watch(root);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]'),
      o = e.target.closest('[data-o]'),
      w = e.target.closest('[data-ai]');
    if (w) {
      who = w.dataset.ai;
      try {
        localStorage.setItem('noan-ai', who);
      } catch (er) {
        /* 괜찮다 */
      }
      pick();
      talk();
      $('[data-ai="' + who + '"]').focus({ preventScroll: true });
      return;
    }
    if (b) {
      on = +b.dataset.b;
      sentence();
      $('[data-b="' + on + '"]').focus({ preventScroll: true });
    } else if (o) {
      val[on] = o.dataset.o;
      sentence();
      talk();
      $('[data-b="' + on + '"]').classList.add('pop');
      $('[aria-pressed=true]', $('#opts')).focus({ preventScroll: true });
    } else if (e.target.id === 'cpy') U.copy(paste(), e.target);
    else if (e.target.id === 'fst') {
      U.ready(!e.target.checked);
      talk();
    }
  });
  root.addEventListener('input', (e) => {
    if (e.target.id !== 'own') return;
    const t = e.target.value.trim() || x.ask[on][2][0];
    val[on] = t;
    $('[data-b="' + on + '"]').textContent = t;
    Array.prototype.forEach.call($('#opts').querySelectorAll('[data-o]'), (b) =>
      b.setAttribute('aria-pressed', String(b.dataset.o === t))
    );
  });
  root.addEventListener('change', (e) => {
    if (e.target.id === 'own') talk();
  });
  addEventListener('hashchange', () => {
    go();
    scrollTo(0, 0);
  });
  go();
})();
