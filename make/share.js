/* make/share.js — 나눠 주기: 쓰는 곳을 고르면 할 일을 한 단계씩 보여 준다.
   방법은 하네스 deliver.py 와 Claude 공유 도움말(2026-12-23)에 맞췄다. */
(function () {
  'use strict';
  const U = window.NoanUI,
    $ = U.$,
    cp = U.cp;
  const me = (t) => '<p class="me2 hot">' + t + '</p>',
    ai = (t) => '<p class="ai2">' + t + '</p>',
    ch = (h) => '<div class="ch">' + h + '</div>';
  const pic = (cls) =>
    '<div class="rs2"><img' + (cls ? ' class="hot"' : '') + ' src="make/video/quiz.webp" alt=""></div>';
  const qr =
    '<svg viewBox="0 0 90 90" width="150" style="justify-self:center" aria-hidden="true"><rect width="90" height="90" rx="8" fill="#fff" stroke="#16233A" stroke-width="3"/><path d="M12 12h22v22H12zM56 12h22v22H56zM12 56h22v22H12z" fill="none" stroke="#16233A" stroke-width="6"/><path d="M20 20h6v6h-6zM64 20h6v6h-6zM20 64h6v6h-6zM42 14h7v7h-7zM42 28h7v7h-7zM42 44h7v7h-7zM56 44h7v7h-7zM71 44h7v7h-7zM14 44h7v7h-7zM28 44h7v7h-7zM56 58h7v7h-7zM71 71h7v7h-7zM42 62h7v7h-7zM56 72h7v7h-7zM71 58h7v7h-7z" fill="#16233A"/></svg>';
  const files = (h) =>
    '<div class="pn2"><b>교사 스튜디오 폴더</b><span class="it' + (h ? ' hot' : '') + '">퀴즈쇼.html</span></div>';
  const I = {
    tv: '<rect x="8" y="10" width="64" height="38" rx="5" fill="#16233A"/><rect x="14" y="16" width="52" height="26" fill="#BFE0C4"/><path d="M28 56h24" stroke="#16233A" stroke-width="5" stroke-linecap="round"/>',
    chat: '<path d="M10 10h60v34H36L22 57V44H10z" fill="#F8DC83"/><path d="M24 27h32" stroke="#16233A" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 14"/>',
    tablet:
      '<rect x="20" y="5" width="40" height="54" rx="7" fill="#fff" stroke="#16233A" stroke-width="4"/><path d="M29 16h9v9h-9zM43 16h9v9h-9zM29 30h9v9h-9zM45 32h5v5h-5z" fill="#16233A"/><path d="M36 51h8" stroke="#16233A" stroke-width="3"/>',
    print:
      '<path d="M24 6h32v16H24z" fill="#fff" stroke="#16233A" stroke-width="3"/><rect x="10" y="20" width="60" height="26" rx="6" fill="#7DB4F2"/><path d="M24 36h32v22H24z" fill="#fff" stroke="#16233A" stroke-width="3"/>',
    link: '<rect x="6" y="14" width="68" height="26" rx="13" fill="#fff" stroke="#16233A" stroke-width="3"/><circle cx="20" cy="27" r="5" fill="#2FA35B"/><path d="M31 27h32" stroke="#16233A" stroke-width="4" stroke-linecap="round"/><path d="M40 46v12M34 52l6 6 6-6" fill="none" stroke="#1568D2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    web: '<circle cx="40" cy="32" r="25" fill="#D8E9FD" stroke="#16233A" stroke-width="3"/><path d="M15 32h50M40 7q-20 25 0 50M40 7q20 25 0 50" fill="none" stroke="#16233A" stroke-width="3"/>'
  };
  const PRIV = [
    '학생 이름과 얼굴이 없는지 봐요.',
    '한 번 밖으로 나간 파일은 되돌리기 어려워요. 이름 대신 번호나 별명을 써요.',
    [
      '퀴즈쇼',
      0,
      '<div class="ck"><p>학생 이름이 없어요</p><p>학생 얼굴 사진이 없어요</p><p class="hot">성적과 전화번호가 없어요</p></div>'
    ],
    '<p class="ln">걱정되면 AI에게 물어봐요.</p>' +
      cp('이 파일에 학생 개인정보가 있는지 살펴봐 줘.') +
      '<p class="ln"><a class="mlink" href="safe.html">정답과 저작권까지 네 가지 확인하기</a></p>'
  ];
  const WAYS = [
    [
      'tv',
      '칠판, TV',
      [
        [
          '파일을 교실 컴퓨터에 옮겨요.',
          '파일 하나에 그림과 글자가 모두 들어 있어서 이 파일만 있으면 돼요.',
          ['USB', 0, files(1)],
          ''
        ],
        [
          '두 번 눌러 열어요.',
          '크롬이나 엣지에서 열려요. 인터넷이 끊겨도 괜찮아요.',
          ['퀴즈쇼.html', 0, pic(1)],
          '<p class="ln">다른 프로그램으로 열리면 오른쪽 단추를 누르고 「연결 프로그램」에서 Chrome을 골라요.</p>'
        ],
        [
          'F11을 눌러 화면을 꽉 채워요.',
          '글자가 가장 크게 보여서 뒷자리에서도 읽을 수 있어요.',
          [
            '퀴즈쇼.html',
            0,
            U.scene('classroom', 'quiz', '<img src="make/video/quiz.webp" alt="">') +
              '<span class="pill hot" style="justify-self:center;font-size:24px">F11</span>'
          ],
          '<p class="ln">칠판에서는 화면 위의 네모 모양 단추를 눌러요. 다시 누르면 돌아와요.</p>'
        ],
        [
          '소리와 글자를 확인해요.',
          '수업 중에 멈추지 않으려고요. 첫 문제까지 미리 한 번 해 봐요.',
          [
            '퀴즈쇼.html',
            0,
            '<div class="ck"><p>뒷자리에서도 글자가 보여요</p><p>소리가 알맞아요</p><p class="hot">정답을 풀어 봤어요</p></div>'
          ],
          ''
        ]
      ]
    ],
    [
      'tablet',
      '학생 태블릿, 휴대폰',
      [
        PRIV,
        [
          'Claude에서 결과를 열고 Share나 Publish를 눌러요.',
          '파일이 인터넷 주소로 바뀌어요. 학생은 주소만 누르면 돼요.',
          ['Claude', 0, pic() + '<span class="btn2 hot">Share</span>'],
          '<p class="ln">Share가 보이면 <b>Anyone with the link</b>를 골라요. 이 선택이 없거나 ChatGPT를 쓰면 파일을 클래스룸이나 메신저로 보내요.</p>'
        ],
        [
          '주소를 AI에게 주고 QR을 부탁해요.',
          '긴 주소를 학생이 직접 치면 틀리기 쉬워요.',
          ['AI 대화', 0, ch(me('이 주소로 QR 만들어 줘') + ai('QR을 만들었어요.'))],
          cp('이 주소로 QR 만들어 줘: ')
        ],
        [
          'QR을 칠판에 띄워요.',
          '학생은 카메라로 찍기만 해요. 로그인이 필요 없는지 내 휴대폰으로 먼저 찍어 봐요.',
          ['QR', 0, U.scene('classroom', '', '<div class="qrb hot">' + qr + '</div>')],
          ''
        ],
        [
          '수업이 끝나면 공유를 꺼요.',
          '주소를 아는 사람은 계속 볼 수 있기 때문이에요.',
          ['Claude', 0, pic() + '<span class="btn2 hot">Only people invited</span>'],
          '<p class="ln">예전 화면은 <b>Unpublish</b>예요. 예전 화면에서 끄면 같은 주소로 다시 켤 수 없어요.</p>'
        ]
      ]
    ],
    [
      'chat',
      '단톡방, 메신저',
      [
        PRIV,
        [
          'AI에게 「2번」이라고 답해요.',
          '받는 사람이 휴대폰으로 보기 좋은 모양으로 만들어 줘요.',
          ['AI 대화', 0, ch(ai('어떻게 받으시겠어요?<br>① TV·화면<br>② 단톡방·메신저') + me('2번'))],
          cp('2번')
        ],
        [
          '받은 파일을 직접 보내요.',
          'AI가 대신 보내지 않아요. 누구에게 가는지 선생님이 확인해야 안전해요.',
          [
            '메신저',
            0,
            '<div class="ch"><p class="me2">퀴즈쇼.html</p><span class="btn2 hot" style="justify-self:end">보내기</span></div>'
          ],
          '<p class="ln">게임 파일은 휴대폰에서 안 열릴 때가 있어요. 그럴 때는 「학생 태블릿, 휴대폰」의 주소로 나눠요.</p>'
        ]
      ]
    ],
    [
      'print',
      '종이 인쇄',
      [
        [
          'AI에게 「4번」이라고 답해요.',
          '화면용 파일을 A4 종이에 맞는 PDF로 바꿔 줘요.',
          ['AI 대화', 0, ch(ai('어떻게 받으시겠어요?<br>③ 학생 태블릿<br>④ 인쇄·PDF') + me('4번'))],
          cp('4번')
        ],
        [
          '한 장만 먼저 뽑아 봐요.',
          '글자가 잘리면 종이가 아까워요. 인쇄 창에서 크기는 100%, 종이는 A4로 맞춰요.',
          ['인쇄', 0, menu(['A4', '크기 100%'], '한 장만')],
          '<p class="ln">정답이 함께 나오면 이렇게 말해요.</p>' + cp('정답은 빼고 문제만 한 장으로 만들어 줘.')
        ]
      ]
    ],
    [
      'link',
      '오래 쓰는 주소',
      [
        PRIV,
        [
          'GitHub에 가입해요.',
          '파일을 올려 두면 무료로 인터넷 주소를 만들어 주는 곳이에요. 비밀번호는 선생님만 알아요.',
          ['github.com', 0, '<span class="btn2 hot">Sign up</span>'],
          '<p class="ln"><a class="mlink" href="https://github.com/signup" target="_blank" rel="noopener">GitHub 가입하기</a></p>'
        ],
        [
          '새 저장소를 만들어요.',
          '저장소는 파일을 담는 상자예요. 이름은 quiz처럼 영어로 짧게 짓고, <b>Public</b>을 골라요. 누구나 볼 수 있다는 뜻이에요.',
          ['github.com/new', 0, menu(['Repository name: quiz', 'Public'], 'Create repository')],
          '<p class="ln"><a class="mlink" href="https://github.com/new" target="_blank" rel="noopener">새 저장소 만들기</a></p>'
        ],
        [
          '파일 이름을 index.html로 바꿔요.',
          '주소를 열면 이 이름의 파일을 맨 먼저 보여 주기로 약속되어 있어요.',
          ['교사 스튜디오 폴더', 0, menu(['퀴즈쇼.html'], 'index.html')],
          ''
        ],
        [
          '파일을 끌어다 올려요.',
          '새 저장소 화면에서 <b>uploading an existing file</b>을 누르고 파일을 놓아요. 그다음 <b>Commit changes</b>를 눌러요. 「저장하기」라는 뜻이에요.',
          ['github.com', 0, menu(['index.html'], 'Commit changes')],
          ''
        ],
        [
          '주소를 켜요.',
          '<b>Settings</b>, <b>Pages</b>를 차례로 누르고, Branch를 <b>main</b>으로 바꾼 뒤 <b>Save</b>를 눌러요.',
          ['github.com', ['Code', 'Settings', 'Pages'], menu(['Branch: main'], 'Save')],
          '<p class="ln">몇 분 뒤 같은 화면에 주소가 나와요. 404가 보이면 조금 더 기다려요.</p>'
        ],
        [
          'QR로 만들어 보여 줘요.',
          '학생은 카메라로 찍기만 하면 돼요. 내 휴대폰으로 먼저 열어 봐요.',
          ['QR', 0, U.scene('classroom', '', '<div class="qrb hot">' + qr + '</div>')],
          cp('이 주소로 QR 만들어 줘: ') +
            '<p class="ln">그만 쓸 때는 Settings 맨 아래에서 저장소를 지우면 주소도 사라져요.</p>'
        ]
      ]
    ],
    [
      'web',
      '클래스룸, 홈페이지',
      [
        PRIV,
        [
          '올릴 곳에 맞는 파일을 부탁해요.',
          '홈페이지는 PDF나 그림이 잘 보이고, 클래스룸은 파일을 그대로 붙일 수 있어요.',
          ['AI 대화', 0, ch(me('학급 홈페이지에 올릴 파일로 줘'))],
          cp('학급 홈페이지에 올릴 파일로 줘.')
        ],
        [
          '자료 올리기에서 파일을 붙여요.',
          '올리기는 선생님이 직접 해요. 누가 볼 수 있는지 고를 수 있어요.',
          ['클래스룸', ['공지', '수업', '학생'], menu(['자료 만들기'], '파일 추가')],
          '<p class="ln">클래스룸은 「자료」 만들기에서 파일 추가, 패들렛은 + 를 누르고 업로드, 학급 홈페이지는 글쓰기에서 첨부를 눌러요.</p>'
        ]
      ]
    ]
  ];
  function menu(L, h) {
    return (
      '<div class="pn2">' +
      L.map((t) => '<span class="it">' + t + '</span>').join('') +
      '<span class="it hot">' +
      h +
      '</span></div>'
    );
  }
  const tabs = $('#ways');
  tabs.innerHTML = WAYS.map(
    (w) =>
      '<button type="button" data-w="' +
      w[0] +
      '"><svg viewBox="0 0 80 64" aria-hidden="true">' +
      I[w[0]] +
      '</svg>' +
      w[1] +
      '</button>'
  ).join('');
  function draw(k) {
    Array.prototype.forEach.call(tabs.children, (b) => b.setAttribute('aria-pressed', String(b.dataset.w === k)));
    U.wizard(
      $('#sw'),
      WAYS.find((w) => w[0] === k)[2],
      '<a class="go" href="index.html#things-h">다른 것도 만들기</a>'
    );
  }
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) draw(b.dataset.w);
  });
  draw(WAYS.some((w) => '#' + w[0] === location.hash) ? location.hash.slice(1) : 'tv');
})();
