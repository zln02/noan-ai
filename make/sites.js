/* make/sites.js — 추천 사이트: 찾기 화면과 하나씩 보는 화면. 목록은 make/sites-data.js 에서 고친다. */
(function () {
  'use strict';
  const { CATS, SITES, SUBJECTS, LOGIN, PRICE, NOT_SEEN, CHECKED } = window.NoanSites;
  const U = window.NoanUI,
    $ = U.$,
    esc = U.esc,
    icon = window.NoanSiteIcon;
  const page = $('#page');
  const cat = (id) => CATS.find((c) => c.id === id);
  const madeName = (id) => (window.NoanMake.ALL.find((x) => x.id === id) || {}).name;
  const tags = (s) => (s.subjects ? s.subjects : ['모든 과목']);
  /* 찾는 조건. 하나씩 보고 돌아와도 그대로 남는다 */
  const want = { text: '', cat: '', subject: '', free: false };
  try {
    Object.assign(want, JSON.parse(sessionStorage.getItem('noan-sites')) || {});
  } catch (e) {
    /* 저장이 막혀도 괜찮다 */
  }
  let listTop = 0;

  const tile = (s) => '<span class="tl7 c-' + cat(s.cat).color + '">' + icon(s.icon) + '</span>';
  const card = (s) =>
    '<li data-id="' +
    s.id +
    '"><a href="#s-' +
    s.id +
    '">' +
    tile(s) +
    '<b>' +
    s.name +
    '</b><p>' +
    s.line +
    '</p><span class="ht">' +
    tags(s)
      .slice(0, 3)
      .map((t) => '<i>#' + t + '</i>')
      .join('') +
    (s.login === 0 && !NOT_SEEN.includes(s.id) ? '<i class="ok">가입 없이</i>' : '') +
    '</span></a></li>';

  /* 띄어쓰기와 큰 글자, 작은 글자를 가리지 않고 찾는다 */
  const flat = (t) => t.toLowerCase().replace(/\s/g, '');
  const haystack = new Map(
    SITES.map((s) => [s.id, flat([s.name, s.by, s.line, s.good, cat(s.cat).name, ...tags(s)].join(' '))])
  );
  function match(s) {
    if (want.cat && s.cat !== want.cat) return false;
    if (want.subject && s.subjects && !s.subjects.includes(want.subject)) return false;
    if (want.free && s.login !== 0) return false;
    return want.text
      .split(/\s+/)
      .filter(Boolean)
      .every((w) => haystack.get(s.id).includes(flat(w)));
  }

  /* ---------- 찾기 화면 ---------- */
  function drawList() {
    page.innerHTML =
      '<div class="find7"><h1>쓸 만한 다른 사이트</h1><p class="lead">' +
      SITES.length +
      '곳을 모았어요. 먼저 찾아보고, 딱 맞는 것이 없으면 직접 만들어요.</p>' +
      '<label class="sch7"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="7"/><path d="M16 16l5 5"/></svg><input id="find" type="search" autocomplete="off" aria-label="사이트 찾기" placeholder="무엇을 하고 싶으세요? 예: 별자리, 포스터"></label></div>' +
      '<div class="ct7" role="group" aria-label="갈래 고르기">' +
      [{ id: '', name: '모두', color: '' }, ...CATS]
        .map(
          (c) =>
            '<button type="button" data-cat="' +
            c.id +
            '">' +
            (c.id
              ? icon(
                  {
                    play: 'pad',
                    lab: 'flask',
                    code: 'block',
                    find: 'image',
                    class: 'timer',
                    show: 'palette',
                    ai: 'notebook',
                    work: 'doc',
                    learn: 'cap'
                  }[c.id]
                )
              : icon('grid')) +
            c.name +
            '</button>'
        )
        .join('') +
      '</div>' +
      '<div class="sj7" role="group" aria-label="과목 고르기">' +
      ['', ...SUBJECTS]
        .map((x) => '<button type="button" data-subject="' + x + '">' + (x || '모든 과목') + '</button>')
        .join('') +
      '<label class="sw7"><input type="checkbox" id="free"><span aria-hidden="true"></span>가입 없이 되는 것만</label></div>' +
      '<p class="cnt7" id="cnt" aria-live="polite"></p><ul class="ls7" id="ls"></ul><div class="none7" id="none" hidden>' +
      U.bot(2) +
      '<div><h2>딱 맞는 것이 없네요</h2><p>그러면 직접 만들어 볼까요? 내 학년과 단원에 맞게 만들 수 있어요.</p><a class="go" href="follow.html#own-idea">부탁 글 만들기</a></div></div>' +
      '<p class="eg">모두 다른 사람이 운영하는 사이트예요. ' +
      CHECKED +
      '에 첫 화면이 열리는 것을 확인했어요. 모든 기능을 써 본 것은 아니고, 가입과 요금은 바뀔 수 있어요. 학생 이름은 넣지 마세요. PhET 화면은 콜로라도 대학교 PhET의 실험이에요.</p>';
    $('#find').value = want.text;
    $('#free').checked = want.free;
    refresh(true);
    document.title = '추천 사이트 | 노안중 AI';
  }
  /* 조건이 바뀌면 남은 카드는 제자리에서 새 자리로 미끄러져 간다 */
  function refresh(first) {
    try {
      sessionStorage.setItem('noan-sites', JSON.stringify(want));
    } catch (e) {
      /* 저장이 막혀도 괜찮다 */
    }
    const box = $('#ls'),
      was = new Map(Array.from(box.children, (li) => [li.dataset.id, li.getBoundingClientRect()]));
    const found = SITES.filter(match);
    box.innerHTML = found.map(card).join('');
    page
      .querySelectorAll('[data-cat]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === want.cat)));
    page
      .querySelectorAll('[data-subject]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.subject === want.subject)));
    $('#cnt').innerHTML = (want.cat ? cat(want.cat).when + ' 좋은 곳, ' : '') + '<b>' + found.length + '곳</b>';
    $('#none').hidden = found.length > 0;
    if (U.still || !box.animate) return;
    Array.from(box.children)
      .slice(0, 24)
      .forEach((li, i) => {
        const old = was.get(li.dataset.id),
          now = li.getBoundingClientRect();
        if (old)
          li.animate(
            [{ transform: 'translate(' + (old.x - now.x) + 'px,' + (old.y - now.y) + 'px)' }, { transform: 'none' }],
            { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }
          );
        else
          li.animate(
            [
              { opacity: 0, transform: 'translateY(18px) scale(.97)' },
              { opacity: 1, transform: 'none' }
            ],
            { duration: 320, delay: first ? i * 25 : 60, easing: 'ease-out', fill: 'backwards' }
          );
      });
  }

  /* ---------- 하나씩 보는 화면 ---------- */
  const fold = (title, body, open) =>
    body
      ? '<details' + (open ? ' open' : '') + '><summary>' + title + '</summary><div>' + body + '</div></details>'
      : '';
  /* 같은 갈래, 같은 과목일수록 앞에. 모자라면 과목을 가리지 않는 곳으로 채운다 */
  function near(s) {
    const shared = (x) => (x.subjects && s.subjects ? x.subjects.filter((t) => s.subjects.includes(t)).length : 0);
    const score = (x) => (x.cat === s.cat ? 2 : 0) + shared(x) * 1.5 + (x.subjects || s.subjects ? 0 : 0.5);
    return SITES.filter((x) => x !== s)
      .map((x) => [score(x), x])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 4)
      .map(([, x]) => x);
  }
  function drawOne(s) {
    const c = cat(s.cat),
      unseen = NOT_SEEN.includes(s.id);
    page.innerHTML =
      '<article class="one7"><div class="top7 c-' +
      c.color +
      '">' +
      U.back('#list').replace('뒤로 가기', '목록으로') +
      '<div class="hd7">' +
      tile(s) +
      '<div><p class="ht">' +
      tags(s)
        .map((t) => '<i>#' + t + '</i>')
        .join('') +
      '</p><h1>' +
      s.name +
      '</h1><p class="ln7">' +
      s.line +
      '</p>' +
      '<dl><div><dt>갈래</dt><dd>' +
      c.name +
      '</dd></div><div><dt>가입</dt><dd>' +
      LOGIN[s.login] +
      '</dd></div><div><dt>값</dt><dd>' +
      PRICE[s.price] +
      '</dd></div></dl>' +
      '<div class="acts"><a class="go" href="' +
      esc(s.url) +
      '" target="_blank" rel="noopener">' +
      '사이트 열기</a>' +
      (madeName(s.make)
        ? '<a class="go2" href="recipe.html#' + s.make + '">비슷한 ' + madeName(s.make) + ' 만들기</a>'
        : '') +
      '</div></div></div></div>' +
      (unseen ? '<p class="warn">이번에는 이 사이트를 열어 보지 못했어요. 화면이 설명과 다를 수 있어요.</p>' : '') +
      '<div class="fd7">' +
      fold('이렇게 써요', '<ol>' + s.steps.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol>', true) +
      fold('이럴 때 좋아요', s.good && '<p>' + esc(s.good) + '</p>') +
      fold('알아 두세요', s.care && '<p>' + esc(s.care) + '</p>') +
      (s.photo
        ? fold(
            '화면 미리 보기',
            '<img src="assets/sites/' +
              s.photo +
              '.webp" alt="' +
              s.name +
              ' 화면" width="500" height="300" loading="lazy">'
          )
        : '') +
      fold(
        '누가 만들었나요',
        '<p>' +
          s.by +
          '</p><p class="hint2">' +
          (unseen ? '아직 확인하지 못했어요.' : CHECKED + '에 첫 화면을 확인했어요.') +
          '</p>'
      ) +
      '</div>' +
      '<section class="rel7"><h2>비슷한 곳도 볼까요?</h2><ul class="ls7">' +
      near(s).map(card).join('') +
      '</ul></section></article>';
    document.title = s.name + ' | 추천 사이트';
    if (!U.still && page.animate)
      $('.hd7 .tl7').animate(
        [
          { transform: 'scale(.6) rotate(-8deg)', opacity: 0 },
          { transform: 'scale(1.06)', opacity: 1, offset: 0.7 },
          { transform: 'none' }
        ],
        { duration: 480, easing: 'ease-out' }
      );
  }

  page.addEventListener('input', (e) => {
    if (e.target.id === 'find') want.text = e.target.value.trim();
    else if (e.target.id === 'free') want.free = e.target.checked;
    else return;
    refresh();
  });
  page.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]'),
      s = e.target.closest('[data-subject]');
    if (c) want.cat = c.dataset.cat;
    else if (s) want.subject = s.dataset.subject;
    else {
      if (e.target.closest('a[href^="#s-"]') && $('#ls')) listTop = scrollY;
      return;
    }
    refresh();
  });
  function route(first) {
    const key = decodeURIComponent(location.hash.slice(1)),
      one = SITES.find((s) => 's-' + s.id === key);
    if (one) drawOne(one);
    else {
      if (CATS.some((c) => c.id === key)) want.cat = key;
      drawList();
    }
    if (first === true) return;
    scrollTo(0, one ? 0 : listTop);
    const h = $('h1', page);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  route(true);
})();
