/* guide/work.js — 안내서 첫 화면(결과 그림으로 고르기 · 찾기)과 안내서 세부(#02 같은 주소).
   글은 data/tasks.json, 결과 그림은 guide/previews.js, 움직임은 guide/play.js, 모양은 shared/base.css 가 맡는다.
   이 브라우저에 남기는 것은 찜·최근 본 카드 번호뿐이다. 이름·내용·검색어는 남기지 않는다. */
(function () {
  'use strict';

  const listView = document.getElementById('gListView');
  const detailView = document.getElementById('gDetailView');
  const out = document.getElementById('gOut');
  const input = document.getElementById('gSearch');
  const chips = document.getElementById('gChips');
  const mine = document.getElementById('gMine');
  const PV = window.NoanPreview,
    PLAY = window.NoanPlay;
  const ARROW =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M8 4l8 8-8 8"/></svg>';
  const HOME_TITLE = document.title;
  let DATA = null,
    GUIDES = [],
    kind = '';

  const esc = (v) =>
    String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  /* ---------- 찜 · 최근 본 ---------- */
  const isNo = (x) => typeof x === 'string' && /^[0-9]{2}[a-z]?$/.test(x);
  function load(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return Array.isArray(v) ? v.filter(isNo) : [];
    } catch (e) {
      return [];
    }
  }
  function save(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (e) {
      /* 저장이 막혀도 괜찮다 */
    }
  }
  const Store = (window.NoanGuideStore = {
    isFav: (no) => load('noan-favs').indexOf(no) !== -1,
    toggleFav(no) {
      const a = load('noan-favs'),
        i = a.indexOf(no);
      if (i === -1) a.unshift(no);
      else a.splice(i, 1);
      save('noan-favs', a);
      return i === -1;
    },
    pushRecent(no) {
      save('noan-recent', [no].concat(load('noan-recent').filter((x) => x !== no)).slice(0, 4));
    }
  });
  const toast = (t) => {
    if (window.NoanApp) window.NoanApp.toast(t);
  };

  /* ---------- 목록에 나오는 것 ---------- */
  const TOOLS = [
    ['quiz', '행사 퀴즈쇼', '한 명씩 나와 문제를 풀고 순위를 겨뤄요.', 'assets/home/quiz.webp', '퀴즈 게임 축제 행사'],
    [
      'vote',
      '학생회 선거',
      '투표용지 인쇄부터 개표 방송까지 이어져요.',
      'assets/home/vote.webp',
      '선거 투표 개표 학생자치'
    ],
    ['dokdo-ox', '독도 OX 퀴즈', '독도 이야기가 맞는지 틀리는지 골라요.', 'assets/home/dokdo-ox.webp', '독도 퀴즈 게임']
  ];
  const byId = (id) => DATA.tasks.find((t) => t.id === id);
  const href = (id) => '#' + byId(id).no;
  const exists = (id) => !!byId(id);
  function titleOf(t) {
    const p = PV.items[t.id],
      a = PV.ask[t.id];
    return p ? p[1] : a ? a[0] : t.title;
  }
  function lineOf(t) {
    const p = PV.items[t.id],
      a = PV.ask[t.id];
    return p ? p[2] : a ? a[1] : t.what || t.when;
  }
  function hayOf(id) {
    const p = PV.items[id] || PV.ask[id] || [],
      t = byId(id);
    return (
      p[1] +
      ' ' +
      p[2] +
      ' ' +
      p[0] +
      (t ? ' ' + [t.title, t.when, t.what, t.tool, t.no].concat(t.keywords || []).join(' ') : '')
    )
      .toLowerCase()
      .replace(/\s+/g, '');
  }
  const card = (id, big) =>
    '<a class="card" href="' +
    href(id) +
    '">' +
    PV.html(id).replace('class="pv', 'class="pv' + (big ? ' w2' : '')) +
    '<h3>' +
    PV.items[id][1] +
    '</h3><p class="s">' +
    PV.items[id][2] +
    '</p></a>';
  const line = (url, t, s) =>
    '<a href="' + url + '"><span><b>' + t + '</b><span>' + s + '</span></span>' + ARROW + '</a>';
  const toolCard = (t) =>
    '<a class="card" href="studio/' +
    t[0] +
    '/"><img class="pic' +
    (t[0] === 'vote' ? ' r' : '') +
    '" src="' +
    t[3] +
    '" alt="" width="1280" height="720" loading="lazy"><h3>' +
    t[1] +
    '</h3><p class="s">' +
    t[2] +
    '</p></a>';

  function drawList() {
    if (!DATA) return;
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const ok = (hay) => words.every((w) => hay.indexOf(w) !== -1);
    const all = Object.keys(PV.items).filter(exists);
    chips.hidden = !!words.length;
    Array.prototype.forEach.call(chips.children, (b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
    document.getElementById('gRest').hidden = !!words.length || !!kind;
    if (words.length) {
      const hit = all.filter((id) => ok(hayOf(id))),
        tools = TOOLS.filter((t) => ok((t[1] + t[2] + t[4]).replace(/\s+/g, '')));
      const asks = Object.keys(PV.ask).filter((id) => exists(id) && ok(hayOf(id)));
      out.innerHTML =
        (hit.length
          ? '<section class="kind"><h2>안내서 ' +
            hit.length +
            '개</h2><div class="gal found">' +
            hit.map((id) => card(id)).join('') +
            '</div></section>'
          : '') +
          (tools.length
            ? '<section class="kind"><h2>수업 도구</h2><div class="gal found">' +
              tools.map(toolCard).join('') +
              '</div></section>'
            : '') +
          (asks.length
            ? '<section class="kind"><h2>막힐 때</h2><div class="ask">' +
              asks.map((id) => line(href(id), PV.ask[id][0], PV.ask[id][1])).join('') +
              '</div></section>'
            : '') || '<p class="none">찾는 내용이 없어요. 짧은 낱말로 다시 찾아보세요. 예) 공문, 퀴즈</p>';
      return;
    }
    out.innerHTML =
      Object.keys(PV.kinds)
        .filter((k) => !kind || kind === k)
        .map((k) => {
          const ids = all.filter((id) => String(PV.items[id][0]) === k),
            lay = PV.kinds[k][2];
          return (
            '<section class="kind"><h2>' +
            PV.kinds[k][1] +
            '</h2><div class="gal ' +
            lay +
            '">' +
            ids.map((id, i) => card(id, !i && lay === 'g1')).join('') +
            '</div></section>'
          );
        })
        .join('') +
      (!kind || kind === 'ask'
        ? '<section class="kind"><h2>막힐 때</h2><div class="ask">' +
          Object.keys(PV.ask)
            .filter(exists)
            .map((id) => line(href(id), PV.ask[id][0], PV.ask[id][1]))
            .join('') +
          line('attach.html#alt', 'AI가 못 한다고 할 때', '내려받기나 파일 만들기가 안 될 때 봐요.') +
          '</div></section>'
        : '');
  }

  function drawMine() {
    const names = (key) =>
      load(key)
        .map((no) => DATA.tasks.find((t) => t.no === no))
        .filter(Boolean)
        .slice(0, 4)
        .map((t) => '<a href="#' + t.no + '">' + esc(titleOf(t)) + '</a>')
        .join('');
    const f = names('noan-favs'),
      r = names('noan-recent');
    mine.innerHTML = f ? '<span>찜한 안내서</span>' + f : r ? '<span>최근 본 안내서</span>' + r : '';
    mine.hidden = !(f || r);
  }

  /* ---------- 안내서 세부 ---------- */
  function markHtml(m, i) {
    return (
      '<span class="g-mark' +
      (m[1] < 6 ? ' is-top' : '') +
      (m[0] < 4 ? ' is-left' : '') +
      '" style="left:' +
      Number(m[0]) +
      '%;top:' +
      Number(m[1]) +
      '%;width:' +
      Number(m[2]) +
      '%;height:' +
      Number(m[3]) +
      '%"><b class="g-mark-no" aria-hidden="true">' +
      (i + 1) +
      '</b><i class="pl-tap"></i></span>'
    );
  }
  function shotHtml(t) {
    if (!t.shot || Array.isArray(t.shot)) return '';
    const marks = t.marks || [];
    const names = marks.map((m) => esc(String(m[4] || '').replace(/^[①-⑳]\s*/, '')));
    return (
      '<div class="shot' +
      (marks.length ? ' play' : '') +
      '"><div class="g-shot-wrap"><div class="pl-cam"><img class="g-shot-img" src="assets/guide/' +
      esc(t.shot) +
      '" alt="' +
      esc(t.shot_caption || t.title + ' 화면') +
      '">' +
      marks.map(markHtml).join('') +
      (marks.length ? PLAY.hand : '') +
      '</div></div>' +
      (marks.length
        ? PLAY.bar(names.map((n, i) => i + 1 + '. ' + n)) +
          '<ol class="g-mark-legend" aria-label="누를 곳">' +
          names.map((n, i) => '<li><b aria-hidden="true">' + (i + 1) + '</b>' + n + '</li>').join('') +
          '</ol>'
        : '<p class="cap">' + esc(t.shot_caption || '') + '</p>') +
      '</div>'
    );
  }
  /* 순서 글의 [단추 이름]은 단추처럼, 화살표는 옅게 */
  const stepText = (s) =>
    esc(s.replace(/^[①-⑳]\s*/, ''))
      .replace(/\[([^\]]+)\]/g, '<span class="key">$1</span>')
      .replace(/\s*→\s*/g, ' <span class="arr">›</span> ');
  function stepsHtml(t) {
    const at = Math.min(PV.shotStep[t.id] || 1, t.steps.length),
      shot = shotHtml(t);
    return (
      '<div class="do' +
      (shot ? '' : ' solo') +
      '"><ol class="st">' +
      t.steps
        .map(
          (s, i) =>
            '<li' +
            (shot && i + 1 === at ? ' class="has-shot"' : '') +
            '><div><p>' +
            stepText(s) +
            '</p>' +
            (i + 1 === at ? shot : '') +
            '</div></li>'
        )
        .join('') +
      '</ol>' +
      (shot
        ? '<aside class="do-side" aria-label="따라 할 화면"><p class="do-no">' +
          at +
          '번 단계의 실제 화면이에요</p></aside>'
        : '') +
      '</div>'
    );
  }
  /* 부탁 글 안의 [ ] 와 「○○」 는 선생님이 바꿔 넣는 자리. 누르면 바로 고쳐 쓸 수 있다 */
  function promptHtml(t) {
    let n = 0;
    const html = esc(t.prompt).replace(/\[[^\]\n]*\]|「[○ ]+」/g, (m) => {
      n++;
      return (
        '<mark class="blank" contenteditable="true" spellcheck="false" role="textbox" aria-label="' +
        m.replace(/[[\]]/g, '') +
        ' 적기" data-was="' +
        m +
        '">' +
        m +
        '</mark>'
      );
    });
    return (
      '<h2>' +
      (n ? '노란 곳을 눌러 내 내용으로 바꾸세요' : '이 부탁 글을 그대로 쓰세요') +
      '</h2><div class="g-prompt"><pre id="gPrompt-' +
      esc(t.id) +
      '" tabindex="0">' +
      html +
      '</pre>' +
      '<div class="acts"><button type="button" class="go g-copybtn">부탁 글 복사</button><a class="go2" href="https://ai.jne.kr/" target="_blank" rel="noopener">아이모두 열기</a></div><span class="g-copyhint" role="status" hidden></span></div>'
    );
  }
  function wayHtml(t) {
    return (
      '<h2>여기서 시작해요</h2><ul class="way">' +
      (t.path || []).map((p) => '<li>' + esc(p) + '</li>').join('') +
      '</ul>' +
      '<p class="hint" style="margin:0 0 16px">' +
      esc((t.prompt_note || '화면 순서대로 하면 돼요.').replace(/^부탁 글 없음\.\s*/, '')) +
      '</p><div class="acts">' +
      (t.id === 'teachable'
        ? ''
        : '<a class="go" href="https://ai.jne.kr/" target="_blank" rel="noopener">아이모두 열기</a>') +
      '</div>'
    );
  }
  function fold(title, body) {
    return body ? '<details><summary>' + title + '</summary><div class="in">' + body + '</div></details>' : '';
  }

  function renderDetail(t, i) {
    const prev = DATA.tasks[i - 1],
      next = DATA.tasks[i + 1],
      pic = PLAY.result(t.id);
    const manuals = GUIDES.filter((g) => g.tool === t.tool);
    const caution = t.caution && t.caution !== t.caution_one ? '<p>' + esc(t.caution) + '</p>' : '';
    const stop = t.caution ? '<p class="stop"><b>확인</b><span>' + esc(t.caution_one || t.caution) + '</span></p>' : '';
    detailView.innerHTML =
      '<article class="d"><a class="back" href="#">‹ 업무 안내서</a><h1>' +
      esc(titleOf(t)) +
      '</h1><p class="lead">' +
      esc(lineOf(t)) +
      '</p>' +
      '<div class="d-top' +
      (t.prompt || !pic ? '' : ' way-top') +
      '"' +
      (pic ? '' : ' style="grid-template-columns:minmax(0,760px)"') +
      '><div class="d-left"><section class="use">' +
      (t.prompt ? promptHtml(t) : wayHtml(t)) +
      '</section>' +
      stop +
      '</div>' +
      (pic
        ? '<figure class="out">' + pic + '<figcaption class="eg">날짜와 숫자는 예시예요.</figcaption></figure>'
        : '') +
      '</div>' +
      '<section class="sec"><h2>따라 하기</h2>' +
      stepsHtml(t) +
      '</section>' +
      '<div class="more">' +
      (t.result_shot
        ? fold(
            'AI가 실제로 만든 결과 보기',
            '<figure class="g-result-shot"><img src="assets/guide/' +
              esc(t.result_shot) +
              '" alt="' +
              esc(t.title) +
              ' 결과 화면" loading="lazy"><figcaption class="cap">가상 학교와 행사 정보로 만든 화면이에요.</figcaption></figure>'
          )
        : '') +
      fold('더 조심할 점', caution + (t.prompt && t.prompt_note ? '<p>' + esc(t.prompt_note) + '</p>' : '')) +
      fold(
        '근거와 확인한 날',
        (t.sources || []).length
          ? '<ul>' +
              t.sources
                .map(
                  (s) =>
                    '<li>' +
                    (s.url
                      ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>'
                      : esc(s.label)) +
                    (s.detail ? ', ' + esc(s.detail) : '') +
                    (s.checked ? ' (' + esc(s.checked) + ')' : '') +
                    '</li>'
                )
                .join('') +
              '</ul>'
          : ''
      ) +
      fold(
        '공식 안내',
        manuals.length
          ? '<ul>' +
              manuals
                .map(
                  (g) =>
                    '<li><a href="' +
                    esc(g.url) +
                    '" target="_blank" rel="noopener">' +
                    esc(g.note || g.source || g.tool) +
                    '</a></li>'
                )
                .join('') +
              '</ul>'
          : ''
      ) +
      '</div>' +
      '<div class="d-tools"><button type="button" class="g-fav-detail" aria-pressed="' +
      Store.isFav(t.no) +
      '">' +
      (Store.isFav(t.no) ? '찜 풀기' : '찜하기') +
      '</button><button type="button" class="g-printcard">이 안내서 인쇄</button></div>' +
      '<nav class="pn" aria-label="다른 안내서">' +
      (prev ? '<a href="#' + prev.no + '">‹ ' + esc(titleOf(prev)) + '</a>' : '<span></span>') +
      (next ? '<a href="#' + next.no + '">' + esc(titleOf(next)) + ' ›</a>' : '') +
      '</nav></article>';
    listView.hidden = true;
    detailView.hidden = false;
    document.title = titleOf(t) + ' · AI 안내서';
    Store.pushRecent(t.no);
    bind(t);
    PLAY.start(detailView);
  }

  /* 넓은 화면에서는 실제 화면을 순서 옆에, 좁은 화면에서는 해당 단계 바로 아래에 둔다 */
  const wide = window.matchMedia('(min-width:1000px)');
  function placeShot() {
    const shot = detailView.querySelector('.do .shot');
    if (!shot) return;
    const to = detailView.querySelector(wide.matches ? '.do-side' : '.has-shot > div');
    if (to && shot.parentNode !== to) to.appendChild(shot);
  }
  if (wide.addEventListener) wide.addEventListener('change', placeShot);

  function bind(t) {
    placeShot();
    const fav = detailView.querySelector('.g-fav-detail');
    fav.addEventListener('click', () => {
      const on = Store.toggleFav(t.no);
      fav.setAttribute('aria-pressed', String(on));
      fav.textContent = on ? '찜 풀기' : '찜하기';
      toast(on ? '찜했어요. 첫 화면 위에 모여요.' : '찜을 풀었어요.');
    });
    detailView.querySelector('.g-printcard').addEventListener('click', () => window.print());
    Array.prototype.forEach.call(detailView.querySelectorAll('.g-shot-img'), (im) =>
      im.addEventListener('error', () => {
        im.closest('.shot').remove();
      })
    );
    Array.prototype.forEach.call(detailView.querySelectorAll('.blank'), (b) => {
      b.addEventListener('focus', () => {
        const r = document.createRange();
        r.selectNodeContents(b);
        const s = getSelection();
        s.removeAllRanges();
        s.addRange(r);
      });
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          b.blur();
        }
      });
      b.addEventListener('paste', (e) => {
        e.preventDefault();
        document.execCommand(
          'insertText',
          false,
          (e.clipboardData || window.clipboardData).getData('text').replace(/\s*\n\s*/g, ' ')
        );
      });
      b.addEventListener('blur', () => {
        if (!b.textContent.trim()) b.textContent = b.dataset.was;
        b.classList.toggle('on', b.textContent !== b.dataset.was);
      });
    });
    const btn = detailView.querySelector('.g-copybtn');
    if (!btn) return;
    const pre = detailView.querySelector('pre'),
      hint = detailView.querySelector('.g-copyhint');
    const done = () => {
      const left = pre.querySelectorAll('.blank:not(.on)').length;
      btn.textContent = '복사했어요';
      btn.classList.add('is-done');
      hint.hidden = false;
      hint.textContent = left
        ? '노란 곳 ' + left + '군데는 붙여 넣은 뒤 채워 주세요.'
        : '아이모두 입력창에 붙여 넣으세요.';
      if (window.NoanFeedback) window.NoanFeedback.copied(btn.closest('.g-prompt'), pre.id);
      setTimeout(() => {
        btn.textContent = '부탁 글 복사';
        btn.classList.remove('is-done');
      }, 2500);
    };
    const byHand = () => {
      const r = document.createRange(),
        s = getSelection();
      r.selectNodeContents(pre);
      s.removeAllRanges();
      s.addRange(r);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      if (ok) done();
      else {
        hint.hidden = false;
        hint.textContent = '글을 선택해 두었어요. Ctrl+C를 누르세요.';
      }
    };
    btn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(pre.textContent).then(done, byHand);
      else byHand();
    });
  }

  /* ---------- 주소 · 시작 ---------- */
  let listY = 0;
  function route() {
    let key = '';
    try {
      key = decodeURIComponent(location.hash.slice(1));
    } catch (e) {
      key = '';
    }
    let i = DATA.tasks.findIndex((t) => t.no === key);
    if (i < 0) i = DATA.tasks.findIndex((t) => t.id === key);
    if (key && i >= 0) {
      if (!listView.hidden) listY = window.scrollY;
      renderDetail(DATA.tasks[i], i);
      window.scrollTo(0, 0);
      return;
    }
    const back = !detailView.hidden;
    detailView.hidden = true;
    detailView.innerHTML = '';
    listView.hidden = false;
    document.title = HOME_TITLE;
    drawMine();
    if (back) window.scrollTo(0, listY);
  }
  function loadJson(path, name) {
    if (!window.fetch) return Promise.resolve(window[name] || null);
    return fetch(path)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .catch(() => window[name] || null);
  }
  chips.innerHTML =
    '<button type="button" data-k="">전체</button>' +
    Object.keys(PV.kinds)
      .map((k) => '<button type="button" class="k' + k + '" data-k="' + k + '">' + PV.kinds[k][0] + '</button>')
      .join('') +
    '<button type="button" data-k="ask">막힐 때</button>';
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      kind = b.dataset.k;
      drawList();
    }
  });
  input.addEventListener('input', drawList);
  document.getElementById('gSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    drawList();
    if (input.value.trim()) out.scrollIntoView({ block: 'start' });
  });
  document.getElementById('gTools').innerHTML = TOOLS.map(toolCard).join('');

  Promise.all([loadJson('data/tasks.json', 'GUIDE_TASKS'), loadJson('data/guides.json', 'GUIDES_DATA')]).then((r) => {
    if (!r[0]) {
      out.innerHTML = '<p class="none">안내서를 불러오지 못했어요. 새로고침해 주세요.</p>';
      return;
    }
    DATA = r[0];
    GUIDES = r[1] || [];
    drawList();
    route();
    window.addEventListener('hashchange', () => {
      if (window.NoanMotion) window.NoanMotion.transition(route);
      else route();
    });
  });
})();
