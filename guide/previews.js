/* guide/previews.js — 안내서마다 「이런 결과가 나와요」 그림.
   진짜 문서가 아니라 예시다(날짜·숫자는 가상). 모양은 shared/base.css 의 .pv 가 정한다.
   줄 하나 = 안내서 하나: '안내서 id': [종류 번호, 제목, 한 줄 설명, 그림]. 글자는 여기서 고치면 된다. */
(function () {
  'use strict';
  const CK =
      '<svg viewBox="0 0 20 20"><rect x="1.2" y="1.2" width="17.600" height="17.600" rx="3" fill="none" stroke="#22262c" stroke-width="1.800"/><path d="M5 10.300l3.600 3.500L15.200 6" fill="none" stroke="#1b5bd2" stroke-width="2.600"/></svg>',
    BX = CK.replace(/<path.*?>/, '');
  const sh = (t, b) => `<div class="sh"><b>${t}</b>${b}</div>`,
    kv = (...a) => `<dl>${a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`,
    tb = (cols, ...rows) =>
      `<div class="tb" style="grid-template-columns:${cols}">${rows.map((r, i) => r.map((c) => `<i${i ? '' : ' class="h"'}>${c}</i>`).join('')).join('')}</div>`,
    ck = (...a) => `<div class="ck">${a.map(([d, t]) => `${d ? CK : BX}<i>${t}</i>`).join('')}</div>`,
    im = (n) => `<img class="im" src="assets/home/${n}.webp" alt="" loading="lazy">`;
  const bar = (...a) =>
    `<div class="bar">${a.map(([k, n, m]) => `<i>${k}</i><span><em style="width:${(n / m) * 100}%"></em></span><i>${n}명</i>`).join('')}</div>`;
  const face = (x, c, d) =>
    `<g transform="translate(${x} 128)"><ellipse cx="0" cy="94" rx="42" ry="7" fill="#0002"/><path d="M-40-52q20-12 40 0q20-12 40 0v128q-20-12-40 0q-20-12-40 0z" fill="${c}"/><path d="M0-52q20-12 40 0v128q-20-12-40 0z" fill="${d}"/><circle cx="-16" cy="2" r="5.500" fill="#22262c"/><circle cx="16" cy="2" r="5.500" fill="#22262c"/><path d="M-9 17q9 9 18 0" fill="none" stroke="#22262c" stroke-width="4" stroke-linecap="round"/></g>`;
  const ART = {
    print: `<svg class="art" viewBox="0 0 400 300"><path d="M52 262l98-16 100 16 98-16v14l-98 17-100-17-98 17z" fill="#0002"/><path d="M52 46l98-16v216l-98 16z" fill="#1f5d8c"/><path d="M150 30l100 16v216l-100-16z" fill="#fff"/><path d="M250 46l98-16v216l-98 16z" fill="#f4f1ea"/><g font-family="inherit" font-weight="800"><text x="67" y="96" font-size="25" fill="#fff" transform="skewY(-9) translate(0 12)">학교</text><text x="67" y="128" font-size="25" fill="#fff" transform="skewY(-9) translate(0 12)">축제</text><text x="164" y="52" font-size="17" fill="#22262c" transform="skewY(9) translate(0 -9)">행사 소개</text><text x="264" y="106" font-size="17" fill="#22262c" transform="skewY(-9) translate(0 14)">참여 방법</text></g><path d="M66 206l30-46 22 26 16-20v50l-68 11z" fill="#f5b942"/><path d="M164 78l70 11v62l-70-11z" fill="#e2684a"/><path d="M164 160l70 11M164 176l70 11M164 192l48 8" stroke="#aab1bb" stroke-width="5"/><path d="M264 100l68-11M264 118l68-11M264 136l50-8" stroke="#aab1bb" stroke-width="5"/><path d="M264 168l42-7v42l-42 7z" fill="#22262c"/></svg>`,
    char: `<svg class="art" viewBox="0 0 400 300">${face(80, '#3f8f5b', '#2f7548')}${face(200, '#3a78c9', '#2b61a8')}${face(320, '#e07a4b', '#c26237')}<g font-family="inherit" font-weight="800" font-size="19" text-anchor="middle" fill="#22262c"><rect x="40" y="244" width="80" height="34" rx="17" fill="#fff"/><text x="80" y="268">시안 1</text><rect x="160" y="244" width="80" height="34" rx="17" fill="#fff"/><text x="200" y="268">시안 2</text><rect x="280" y="244" width="80" height="34" rx="17" fill="#fff"/><text x="320" y="268">시안 3</text></g></svg>`,
    solar: `<svg class="art" viewBox="0 0 400 300"><rect width="400" height="300" fill="#141b38"/><circle cx="-30" cy="150" r="104" fill="#f7a823"/><circle cx="-30" cy="150" r="88" fill="#fcc84a"/><g><circle cx="106" cy="150" r="8" fill="#a99a8c"/><circle cx="142" cy="150" r="13" fill="#e3b778"/><circle cx="184" cy="150" r="14" fill="#4c8fdc"/><path d="M176 143q7-5 11 1t8 2q-1 9-9 12q-1-6-6-7t-4-8z" fill="#69b36f"/><circle cx="224" cy="150" r="10" fill="#cf5f3c"/><circle cx="288" cy="150" r="36" fill="#dcae82"/><path d="M254 140h68M252 152h72M256 166h64" stroke="#b9835a" stroke-width="5"/><circle cx="366" cy="150" r="26" fill="#e9cf96"/><ellipse cx="366" cy="150" rx="44" ry="9" fill="none" stroke="#cdb27c" stroke-width="5" transform="rotate(-14 366 150)"/></g><g font-family="inherit" font-weight="700" font-size="16" fill="#fff" text-anchor="middle"><text x="184" y="190">지구</text><text x="288" y="212">목성</text><text x="358" y="212">토성</text></g></svg>`,
    quiz: `<svg class="art" viewBox="0 0 400 300"><rect x="28" y="26" width="344" height="92" rx="10" fill="#fff"/><g font-family="inherit" font-weight="800"><text x="200" y="80" font-size="25" text-anchor="middle" fill="#22262c">얼음이 녹는 현상은?</text><g font-size="21" fill="#fff"><rect x="28" y="130" width="166" height="66" rx="8" fill="#c8382f"/><path d="M50 174l12-22 12 22z"/><text x="88" y="171">응고</text><rect x="206" y="130" width="166" height="66" rx="8" fill="#1f62c4"/><path d="M240 150l13 13-13 13-13-13z"/><text x="266" y="171">융해</text><rect x="28" y="208" width="166" height="66" rx="8" fill="#a66300"/><circle cx="62" cy="241" r="11"/><text x="88" y="249">기화</text><rect x="206" y="208" width="166" height="66" rx="8" fill="#2a7a3f"/><path d="M229 230h22v22h-22z"/><text x="266" y="249">승화</text></g></g></svg>`
  };
  /* id: [kind, title, one line, picture] */
  const W = {
    letter: [
      1,
      '가정통신문 쓰기',
      '행사 정보만 채우면 초안이 나와요.',
      sh(
        '도서관 체험 주간 안내',
        '<p style="margin-bottom:3cqw">학생들이 책을 골라 나누어 읽는 도서관 체험 주간을 운영합니다.</p>' +
          kv(
            ['날짜', '11월 18일(수) 3~4교시'],
            ['장소', '학교 도서관'],
            ['대상', '중학교 1학년'],
            ['준비물', '읽던 책, 필기구'],
            ['회신', '11월 11일(수)까지'],
            ['문의', '도서관 담당 교사']
          )
      )
    ],
    notice: [
      1,
      '홈페이지·알림 글 만들기',
      '통신문 하나를 두 가지 길이로 줄여요.',
      '<div class="bb" style="left:7cqw;right:16cqw;top:7cqw"><b>홈페이지</b>11월 18일 도서관에서 1학년 체험 주간을 운영합니다. 읽던 책과 필기구를 준비해 주세요.</div><div class="bb" style="right:7cqw;left:34cqw;bottom:7cqw;background:#ffe45c"><b style="color:#5d5312">알림앱</b>18일(수) 도서관 체험, 책 챙기기</div>'
    ],
    'parent-faq': [
      1,
      '학부모 FAQ 만들기',
      '안내문에서 자주 나올 질문을 뽑아요.',
      sh(
        '자주 묻는 질문',
        '<p><u>Q</u> <strong>무엇을 챙기나요?</strong></p><p style="margin-bottom:2.6cqw">읽고 있는 책 한 권이요.</p><p><u>Q</u> <strong>언제까지 회신하나요?</strong></p><p>4월 5일 17시까지요.</p>'
      )
    ],
    consent: [
      1,
      '학생 등록 전 동의서',
      '학생과 AI를 쓰기 전에 먼저 받아요.',
      sh(
        '보호자 동의서',
        ck([1, '수집 항목을 확인했습니다'], [1, '이용에 동의합니다'], [0, '동의하지 않습니다']) +
          '<p style="margin-top:6cqw;border-top:1px solid #aab1bb;padding-top:2cqw;color:#667080">보호자 서명</p>'
      )
    ],
    official: [
      2,
      '긴 공문에서 할 일만 뽑기',
      '할 일과 기한을 쪽수까지 찾아요.',
      sh(
        '공문에서 할 일',
        tb(
          '1.5fr 1fr .6fr',
          ['할 일', '기한', '근거'],
          ['참가 여부 회신', '<u>11월 6일</u>', '2쪽'],
          ['계획서 제출', '<u>11월 13일</u>', '3쪽'],
          ['담당 정하기', '확인 필요', '1쪽'],
          ['서식 내려받기', '제출 전', '붙임 1'],
          ['결과 보고', '<u>12월 4일</u>', '4쪽']
        )
      )
    ],
    review: [
      2,
      '다 쓴 문서 검토받기',
      '틀린 날짜와 빠진 정보를 찾아요.',
      sh(
        '안내문 검토',
        '<p>일시: 11월 18일 <s>(화)</s> <u>(수)</u></p><p>장소: 학교 도서관</p><p>문의: <u>빠져 있어요</u></p><p>회신 기한이 표와 <u>달라요</u></p>'
      )
    ],
    regread: [
      2,
      '긴 지침에서 내 항목만 뽑기',
      '내 담당만 근거 쪽수와 함께 받아요.',
      sh(
        '내 담당 항목',
        tb(
          '1.4fr 1fr .7fr',
          ['할 일', '마감', '쪽수'],
          ['기록 점검', '학기 말', '<u>24쪽</u>'],
          ['정정 신청', '수시', '<u>31쪽</u>'],
          ['최종 확인', '2월', '<u>40쪽</u>']
        )
      )
    ],
    manyfiles: [
      2,
      '자료 여러 개에서 답 찾기',
      '질문마다 어느 파일에 있는지 알려 줘요.',
      sh(
        '질문별 근거',
        tb(
          '1.2fr 1.3fr .6fr',
          ['질문', '파일', '쪽'],
          ['접수 기간', '모집 요강', '4'],
          ['제출 서류', '안내 자료', '7'],
          ['면접 날짜', '<u>서로 달라요</u>', '2, 9']
        )
      )
    ],
    plan: [
      3,
      '계획서 쓰기',
      '공문을 근거로 뼈대를 잡아요.',
      sh(
        '독서 주간 운영 계획',
        '<p>1. 목적</p><p>2. 대상과 기간</p><p>3. 추진 내용</p><p>4. 예산 <u>확인 필요</u></p><p>5. 기대 효과</p>'
      )
    ],
    minutes: [
      3,
      '회의록 정리하기',
      '결정, 담당, 기한만 남겨요.',
      sh(
        '행사 준비 회의록',
        tb(
          '.7fr 1.7fr 1fr',
          ['상태', '내용', '기한'],
          ['결정', '두 모둠으로 참여', '-'],
          ['할 일', '활동지 준비', '11월 13일'],
          ['미정', '작품 전시 장소', '다음 회의']
        )
      )
    ],
    'event-plan': [
      3,
      '행사 운영표 만들기',
      '시간표와 역할을 한 표에 담아요.',
      sh(
        '독서 체험 주간',
        tb(
          '1fr 1.7fr 1fr',
          ['시간', '내용', '담당'],
          ['13:30', '학급별 출석', '학급 담당'],
          ['13:40', '모둠 활동', '활동 담당'],
          ['15:00', '정리와 이동', '정리 담당']
        )
      )
    ],
    directive: [
      3,
      '업무 부탁 글 쓰기',
      '메모를 체크리스트로 바꿔요.',
      sh(
        '행사 준비 부탁',
        ck([1, '안내문 확인 (4월 1일)'], [1, '활동지 인쇄 (4월 3일)'], [0, '도서관 자리 배치'], [0, '회신 모으기'])
      )
    ],
    handover: [
      3,
      '인수인계 문서 만들기',
      '다음 담당자가 볼 한 쪽을 만들어요.',
      sh(
        '독서 행사 인수인계',
        kv(['1', '운영 계획 결재'], ['2', '가정에 안내'], ['3', '참여 신청 모으기'], ['4', '결과 정리와 보관'])
      )
    ],
    'kit-approval-draft': [
      3,
      '내부 결재 문안 쓰기',
      '본문과 붙임을 빠짐없이 챙겨요.',
      sh(
        '독서 체험 주간 운영',
        '<p>1. 관련: 학교 교육계획</p><p>2. 아래와 같이 운영하고자 합니다.</p><p style="margin-top:3cqw">붙임 1. 운영 계획 1부</p><p>붙임 2. 가정통신문 1부</p>'
      )
    ],
    'kit-survey-summary': [
      4,
      '설문 결과 요약하기',
      '응답을 넣으면 비율과 그래프가 나와요.',
      sh('만족도 응답 12명', bar(['매우 만족', 5, 5], ['만족', 4, 5], ['보통', 2, 5], ['불만족', 1, 5]))
    ],
    'kit-reply-tracker': [
      4,
      '회신 집계하기',
      '제출과 미제출을 자동으로 세요.',
      sh(
        '회신 현황',
        '<p style="font-size:14cqw;font-weight:800;line-height:1.1;letter-spacing:-.05em">62.5%</p><p style="margin-top:3cqw">8명 중 <strong>5명 제출</strong></p>'
      )
    ],
    survey: [
      4,
      '설문 돌리고 모으기',
      '주소로 보내고 답을 모아요.',
      sh(
        '행사 만족도 조사',
        '<p style="margin-bottom:3cqw">1. 행사가 도움이 되었나요?</p>' +
          ['매우 그렇다', '그렇다', '보통이다']
            .map(
              (x, i) =>
                `<p><svg viewBox="0 0 12 12" style="width:4.4cqw;vertical-align:-.6cqw;margin-right:2cqw"><circle cx="6" cy="6" r="5" fill="none" stroke="#667080"/>${i ? '' : '<circle cx="6" cy="6" r="3" fill="#1b5bd2"/>'}</svg>${x}</p>`
            )
            .join('')
      )
    ],
    worksheet: [
      5,
      '활동지와 문항 만들기',
      '난이도별 문항과 해설을 받아요.',
      sh(
        '기울기와 y절편 읽기',
        '<p style="color:#667080;margin-bottom:2.6cqw">10분 형성평가</p><p><strong>1. y = 3x + 2의 y절편은?</strong></p><p style="margin-bottom:2.6cqw">① 3　② 2　③ -2　④ 0</p><p><strong>2. y = -4x + 1의 기울기는?</strong></p><p>① 1　② -1　③ -4　④ 4</p>'
      )
    ],
    'lesson-plan': [5, '수업 지도안 초안', '한 차시 흐름을 표로 받아요.', im('lesson')],
    quiz: [5, '수업 중 퀴즈로 확인하기', '얼마나 이해했는지 바로 봐요.', ART.quiz],
    rubric: [
      5,
      '평가 기준표 만들기',
      '눈으로 볼 수 있는 행동으로 나눠요.',
      sh(
        '발표 평가',
        tb(
          '.8fr 1.3fr 1.3fr',
          ['요소', '상', '중'],
          ['내용', '근거 2개', '근거 1개'],
          ['전달', '청중 보기', '원고 보기'],
          ['협력', '모두 참여', '일부 참여']
        )
      )
    ],
    solar: [5, '태양계 설명 자료', '행성 그림 카드와 이름표를 만들어요.', ART.solar],
    teachable: [
      5,
      'AI가 배우는 과정 보여 주기',
      '코딩 없이 사진을 구분하게 해요.',
      sh(
        '이 사진은 무엇일까요?',
        '<div class="bar" style="grid-template-columns:16cqw minmax(0,1fr) 13cqw;margin-top:5cqw"><i>연필</i><span><em style="width:91%;background:#e07a1f"></em></span><i>91%</i><i>지우개</i><span><em style="width:9%;background:#b8447a"></em></span><i>9%</i></div>'
      )
    ],
    slides: [6, '발표자료 만들기', '주제만 넣고 초안을 받아요.', im('slides')],
    print: [6, '팜플렛·포스터 만들기', '템플릿을 골라 글만 바꿔요.', ART.print],
    character: [6, '학교 캐릭터 만들기', '시안을 받아 투표로 정해요.', ART.char]
  };

  /* 종류 번호 → [고르는 단추 이름, 구역 제목, 배치] */
  const KINDS = {
    1: ['알리기', '학부모와 학생에게 알리기', 'g1'],
    2: ['읽고 확인', '읽고, 찾고, 확인하기', 'g1'],
    3: ['계획과 회의', '계획하고 나누기', ''],
    4: ['모으고 세기', '모으고 세기', 'duo'],
    5: ['수업과 평가', '수업과 평가 준비하기', ''],
    6: ['보여 줄 자료', '보여 줄 자료 만들기', 'tri']
  };
  /* 결과물이 없는 안내서는 그림 대신 「막힐 때」 줄로 보여 준다 */
  const ASK = {
    auth: ['아이모두를 처음 써요', '처음 한 번만 인증을 등록하면 메뉴가 모두 열려요.'],
    propro: ['미리캔버스 Pro가 안 보여요', '교육용 Pro가 붙었는지 확인하는 곳이에요.']
  };
  /* 화면 그림(shot)이 어느 단계의 화면인지 */
  const SHOT_STEP = {
    auth: 4,
    letter: 2,
    review: 2,
    official: 2,
    plan: 2,
    minutes: 3,
    print: 2,
    propro: 3,
    slides: 2,
    survey: 3,
    notice: 1,
    consent: 3,
    character: 1,
    solar: 1,
    worksheet: 2,
    quiz: 2,
    teachable: 2,
    regread: 2,
    manyfiles: 2,
    directive: 3,
    'event-plan': 3,
    'lesson-plan': 3,
    rubric: 3,
    'parent-faq': 3,
    handover: 3
  };
  window.NoanPreview = {
    items: W,
    kinds: KINDS,
    ask: ASK,
    shotStep: SHOT_STEP,
    html: function (id) {
      return W[id] ? '<div class="pv k' + W[id][0] + '" aria-hidden="true">' + W[id][3] + '</div>' : '';
    }
  };
})();
