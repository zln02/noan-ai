/* make/safe.js — 학생에게 주기 전에: 네 가지 확인표. 누른 것은 저장하지 않는다(자료마다 새로 확인해야 한다). */
(function () {
  'use strict';
  const U = window.NoanUI,
    $ = U.$;
  /* [이름, 할 일, AI에게 할 말] */
  const CHECKS = [
    [
      '정답이 맞아요',
      '모든 문제를 직접 풀어 봐요. AI는 틀린 답도 자신 있게 말해요.',
      '모든 문제를 처음부터 다시 풀고, 답이 다른 문제를 알려 줘.'
    ],
    [
      '학생 정보가 없어요',
      '이름, 얼굴, 번호, 점수가 보이지 않는지 봐요.',
      '이 파일에 학생 개인정보가 있는지 살펴봐 줘.'
    ],
    [
      '남의 것을 베끼지 않았어요',
      '글과 그림이 어디에서 왔는지 봐요. 모르면 빼요.',
      '다른 사람의 글, 그림, 캐릭터가 들어 있으면 찾아서 새로 만들어 줘.'
    ],
    [
      '학생 기기에서 열려요',
      '학생 태블릿 한 대로 처음부터 끝까지 해 봐요.',
      '오래된 태블릿에서도 열리게 하고 글자를 크게 해 줘.'
    ]
  ];
  const box = $('#chk'),
    left = $('#left');
  box.innerHTML = CHECKS.map(
    (c, i) =>
      '<li><button type="button" aria-pressed="false" data-i="' +
      i +
      '"><span class="bx" aria-hidden="true"></span><span><b>' +
      c[0] +
      '</b><small>' +
      c[1] +
      '</small></span></button>' +
      U.cp(c[2]) +
      '</li>'
  ).join('');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[aria-pressed]');
    if (!b) return;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    const n = CHECKS.length - box.querySelectorAll('[aria-pressed="true"]').length;
    left.textContent = n ? n + '가지 남았어요.' : '모두 확인했어요. 이제 나눠 줘도 좋아요!';
    left.classList.toggle('ok', !n);
  });
  $('#line').innerHTML = U.cp('이 자료는 AI의 도움을 받아 만들고 선생님이 확인했어요.');
})();
