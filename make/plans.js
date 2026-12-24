/* make/plans.js — 요금과 모델. 숫자는 make/data.js 에서 고친다. */
(function () {
  'use strict';
  const M = window.NoanMake,
    U = window.NoanUI,
    $ = U.$;
  const won = (d) => {
    const k = Math.round((d * M.WON) / 1000);
    return !d
      ? '0원'
      : '약 ' + (k >= 10 ? Math.floor(k / 10) + '만 ' + (k % 10 ? (k % 10) + '천 ' : '') : k + '천 ') + '원';
  };
  const usd = (d) => (d ? d.toLocaleString('en-US') + '달러' : '돈을 내지 않아요');
  let ai = 'claude',
    year = false;
  const cell = (n) =>
    n
      ? '<div class="bts" role="img" aria-label="Pro 배터리 ' + n + '개만큼">' + '<i></i>'.repeat(n) + '</div>'
      : ai === 'claude'
        ? '<div class="bts no" role="img" aria-label="양을 알 수 없는 배터리"><i></i></div>'
        : '';
  function draw() {
    const P = M.PLANS[ai];
    Array.prototype.forEach.call($('#ais').children, (b) => b.setAttribute('aria-pressed', String(b.dataset.a === ai)));
    Array.prototype.forEach.call($('#per').children, (b) =>
      b.setAttribute('aria-pressed', String((b.dataset.y === '1') === year))
    );
    $('#cards').className = 'pcs n' + P.list.length;
    $('#cards').innerHTML = P.list
      .map((p) => {
        const [name, m, y, bots, b, line, can, note] = p,
          total = y || m * 12,
          save = y ? Math.round((1 - y / (m * 12)) * 100) : 0;
        return (
          '<article class="pc"><h3>' +
          name +
          '</h3><div class="pv2">' +
          U.bot(1) +
          (bots > 1 ? U.bot(2) : '') +
          (bots > 2 ? U.bot(3) : '') +
          '</div>' +
          cell(b) +
          '<p class="pw">' +
          won(year ? total : m) +
          '</p><p class="pu">' +
          (m ? (year ? '1년에 ' : '한 달에 ') : '') +
          usd(year ? total : m) +
          (year && m ? (y ? '. 한 번에 내면 ' + save + '% 싸요' : '. 달마다 12번 낸 값이에요') : '') +
          '</p><p class="pl1">' +
          line +
          '</p><ul>' +
          can.map((c) => '<li>' + c + '</li>').join('') +
          '</ul>' +
          (note ? '<p class="pn3">' + note + '</p>' : '') +
          '</article>'
        );
      })
      .join('');
    $('#unit').innerHTML = P.unit + ' <a href="' + P.site + '" target="_blank" rel="noopener">공식 요금 보기</a>';
    $('#bots').innerHTML = P.bots
      .map(
        (b, i) =>
          '<li>' +
          U.bot(i + 1) +
          '<div><b>' +
          U.BOTS[i + 1] +
          '</b><strong>' +
          b +
          '</strong><p>' +
          [
            '짧은 글, 타이머, 미리 만든 틀의 게임',
            '게임, 슬라이드, 영상. 대부분 이걸로 충분해요',
            '두 번 고쳐도 안 되는 어려운 일'
          ][i] +
          '</p><p class="cs">' +
          ['배터리를 가장 적게 써요', '배터리를 알맞게 써요', '배터리를 빨리 써요'][i] +
          '</p></div></li>'
      )
      .join('');
  }
  $('#ais').innerHTML = Object.keys(M.PLANS)
    .map(
      (k) =>
        '<button type="button" data-a="' +
        k +
        '">' +
        U.logo({ claude: 'claude', gpt: 'openai', google: 'google' }[k]) +
        M.PLANS[k].name +
        '</button>'
    )
    .join('');
  $('#per').innerHTML = '<button type="button" data-y="0">한 달</button><button type="button" data-y="1">1년</button>';
  $('#ais').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      ai = b.dataset.a;
      draw();
    }
  });
  $('#per').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      year = b.dataset.y === '1';
      draw();
    }
  });
  draw();
  $('#use').innerHTML = ['docs', 'game', 'webapp', 'slides']
    .map((k) => {
      const t = M.TASKS[k];
      return (
        '<li><b>' +
        t[0] +
        '</b><span class="br"><i style="width:' +
        ((t[3] / 3.1) * 100).toFixed(0) +
        '%"></i></span><strong>' +
        (t[3] === 1 ? '기준' : t[3] + '배') +
        '</strong><small>토큰 약 ' +
        t[2] +
        '만 개, ' +
        t[4] +
        '</small></li>'
      );
    })
    .join('');
  const st = $('#sw');
  st.innerHTML =
    U.win([
      'Claude',
      ['새 대화', 'Plugins'],
      '<div class="ch"><p class="me2">3번 문제가 또 안 고쳐졌어</p><span class="in">무엇이든 물어보세요</span><span class="md hot">Sonnet</span></div>'
    ]) + U.HAND;
  requestAnimationFrame(() => U.point(st));
  addEventListener('load', () => U.point(st));
  $('#mask').innerHTML = U.cp(
    '지금 쓰는 모델 이름을 알려 줘. 이 일에 부족하면 어떤 모델로 바꾸면 좋을지, 왜 그런지, 어디를 눌러야 하는지 쉬운 말로 알려 줘.'
  );
})();
