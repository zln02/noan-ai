/* Project a public, server-confirmed snapshot. There is deliberately no timer,
   forecast or threshold that can make the screen elect a team. */
function publicRace(state, labels, readCue, now) {
  const race = state.races[0],
    numbers = race.numbers.slice(),
    total = race.total;
  const { expected, phase } = state,
    hold = state.hold ?? 0;
  const safe = (n) => Number.isSafeInteger(n) && n >= 0;
  const validNumbers =
    numbers.length === 2 &&
    numbers.every((n) => Number.isInteger(n) && n > 0 && n < 100) &&
    numbers[0] !== numbers[1];
  const [a, b, invalid] = Array.isArray(race.counts) ? race.counts : [];
  const balanced =
    validNumbers &&
    Array.isArray(race.counts) &&
    race.counts.length === 3 &&
    [a, b, invalid, total, hold, expected].every(safe) &&
    expected > 0 &&
    total <= expected &&
    a + b + invalid + hold === total;
  // Legacy channels can hide interim totals. They keep 'delayed' after approval.
  const open = balanced && !state.paused && (!state.delayed || phase === 'announced');
  const final = open && phase === 'announced' && total === expected && hold === 0 && a !== b;
  const live = open && phase === 'counting';
  const count = live ? { a, b, total, expected, hold, numbers } : null;
  const beat = readCue(count, now);
  const leader = final ? numbers[Number(b > a)] : null;
  const cue = final
    ? [1, 2].includes(leader)
      ? 'win' + leader
      : 'win'
    : live
      ? 'counting'
      : ['review', 'ready'].includes(phase)
        ? phase
        : 'quiet';
  const ratio = safe(expected) && expected && safe(total) ? Math.min(1, total / expected) : 0;
  return {
    cue,
    ratio,
    beat,
    count,
    turned: live && total < expected && !!readCue.turned,
    sealed: live && total === expected,
    final,
    title: labels.title,
    school: typeof labels.school === 'string' && labels.school.trim() ? labels.school.trim() : '노안중학교',
    practice: !!state.practice,
    phase,
    paused: !!state.paused,
    blocked: !open && !['review', 'ready'].includes(phase),
    teams: labels.races[0].names.map((s) => s.split(' · ')),
    numbers,
    expected,
    total,
    hold: live ? hold : 0,
    counts: (live && total < expected) || final ? [a, b, invalid] : null,
  };
}

window.createStationShow = function (host, board) {
  'use strict';
  host.classList.add('rink');
  const $ = (q) => host.querySelector(q);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const roles = ['2학년 회장', '2학년 부회장', '1학년 부회장'];
  const fmt = (n) => n.toLocaleString('ko-KR');
  board.innerHTML = `
    <div id="stage">
      <div id="ice"></div><div id="corner"></div>
      <canvas aria-hidden="true" id="ground"></canvas><canvas aria-hidden="true" id="arena"></canvas>
      <canvas aria-hidden="true" id="fx"></canvas><video playsinline muted id="opener" aria-hidden="true" preload="none"></video>
      <div id="print">
        <div id="gold"></div>
        <div id="mast">
          <div class="race-title"><strong></strong><div id="chip"></div></div>
          <div class="station-id">
            <small role="status"><b></b><i></i></small>
            <span class="studio-credit">CLOVA Dubbing</span>
          </div>
        </div>
        <div id="standby"><span class="school-sign"></span><strong>학생회 임원 선거</strong><b>개표방송</b><i class="snow-mark" aria-hidden="true"></i></div>
        <div id="flash"></div>
        <div id="audit-art" aria-hidden="true">
          <svg viewBox="0 0 180 180" width="100%" height="100%" fill="none">
            <circle cx="90" cy="90" r="84" fill="#04152c" fill-opacity=".43" stroke="#9ceaff66" stroke-width="1"/>
            <circle class="audit-ring" cx="90" cy="90" r="73" stroke="#85f9f2" stroke-width="3" stroke-dasharray="50 8 4 14.46" stroke-linecap="round"/>
            <g stroke="#ddfaff" stroke-width="5" stroke-linecap="round">
              <path d="M90 37v106M44 63l92 54M44 117l92-54"/>
              <path d="M75 45l15 15 15-15M75 135l15-15 15 15M44 81l20-6-5-20M136 81l-20-6 5-20M44 99l20 6-5 20M136 99l-20 6 5 20"/>
            </g>
            <path d="M90 73l16 17-16 17-16-17z" fill="#277695" stroke="white" stroke-width="4"/>
          </svg>
        </div>
        <div id="band">
          <div id="flag"></div><div id="match"></div>
          <div id="confirm"><strong></strong><span></span></div>
          <div class="champions"></div><div id="result"></div>
          <div id="meter"><span id="count"></span><div id="track"><div></div></div><span id="ratio"></span><span id="bad"></span></div>
        </div>
      </div>
      <div id="wipe" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    </div>
    <section class="rink-summary" aria-label="개표 정보"></section>`;
  const stage = $('#stage'),
    flash = $('#flash'),
    flag = $('#flag');
  const card = () => `<div class="team"><div class="members"></div>
    <div class="score-line"><div class="stats"><strong></strong></div><div class="points"></div></div>
    <b class="gain" hidden></b></div>`;
  $('#match').innerHTML = card() + card();
  const tiles = Array.from($('#match').children);
  let display = null,
    last = null,
    intro = false,
    releaseSeconds = 0,
    timer,
    previousMode = '',
    dead = false;
  let track,
    passUntil = 0;
  try {
    track = window.createIceTrack?.(stage);
  } catch {
    /* Scores still work without canvas. */
  }
  const part = (parent, tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  function roster(el, names) {
    if (el.children.length === 3 && names.every((n, i) => el.children[i].lastChild.textContent === n)) return;
    el.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const line = part(el, 'div');
      const role = part(line, 'span', roles[i]);
      role.className = 'office';
      if (i === 0) line.classList.add('president');
      part(line, 'strong', names[i] || '');
    }
  }
  function fit() {
    if (dead) return;
    const rows = stage.querySelectorAll(
      '#mast strong,#standby strong,.members strong,.members span,.champions strong,.points,#meter,#result'
    );
    for (const row of rows) row.style.removeProperty('transform');
    const factors = Array.from(rows, (row) => {
      // Names are centred at their intrinsic width, then fitted around the
      // centre of their own cell, including four-syllable and long names.
      const cell = row.closest('.members,.champions');
      const available = cell ? row.parentElement.clientWidth - Math.max(3, row.parentElement.clientWidth * .065) : row.clientWidth;
      return available > 0 && row.scrollWidth > available + 1 ? available / row.scrollWidth : 1;
    });
    rows.forEach((row, i) => {
      if (factors[i] < 1) row.style.transform = 'scaleX(' + factors[i] + ')';
    });
  }
  function animate(el, frames, duration) {
    if (!motion.matches && el.animate) el.animate(frames, { duration, easing: 'cubic-bezier(.19,.83,.32,1)' });
  }
  function headline(title, sub, win, names) {
    const key = JSON.stringify([title, sub, win, names]);
    if (previousMode === key) return;
    previousMode = key;
    flash.replaceChildren();
    flash.classList.toggle('tv-victory', win);
    if (win) {
      const heading = part(flash, 'h1');
      part(heading, 'span', title.replace(/ 당선$/, ''));
      heading.append(' ');
      part(heading, 'b', '당선');
      part(flash, 'em', '축하합니다!');
      roster($('.champions'), names);
    } else {
      $('.champions').replaceChildren();
      if (title) part(flash, 'span', title);
      if (sub) part(flash, 'em', sub);
    }
    // Repainting the margin must not replay the entire headline on each vote.
    if (win || stage.dataset.mode !== 'counting') {
      animate(flash, [{ opacity: 0, translate: '0 .8cqw' }, { opacity: 1, translate: '0 0' }], win ? 540 : 230);
    }
  }
  function signal() {
    const status = $('.vs-status').textContent;
    const practice = display?.practice;
    const badge = $('#mast small b'), channel = $('#mast small i');
    const preview = status === '미리보기';
    const label = preview ? '연습 방송' : practice ? '연습' : '개표방송';
    const line = preview ? '' : status.replace('채널 ', '').replace(' · 연결됨', ' 연결됨');
    if (badge.textContent !== label) badge.textContent = label;
    if (channel.textContent !== line) channel.textContent = line;
    stage.toggleAttribute('data-practice', !!practice);
  }
  function render(event = '', fresh = false) {
    if (!display || dead) return;
    const d = display;
    const { total, expected, hold, numbers, teams, ratio } = d;
    const win = d.final && !intro,
      visible = !!d.counts && (!d.final || win);
    const [a, b, bad] = visible ? d.counts : [0, 0, 0],
      gap = Math.abs(a - b),
      left = expected - total;
    const idx = Number(b > a),
      valid = a + b;
    const shares = valid ? [Math.round((a * 1000) / valid), 1000 - Math.round((a * 1000) / valid)] : null;
    const percent = (i) => shares ? (shares[i] / 10).toFixed(1) + '%' : '';
    const ready = d.phase === 'ready';
    const status = win
      ? '최종 결과'
      : intro
        ? '선관위 확인 완료'
        : ready
          ? '개표 준비'
          : d.paused
            ? '입력 일시정지'
            : d.phase === 'checking'
              ? '표를 다시 세는 중'
              : d.blocked
                ? '집계 확인 중'
                : !visible
                  ? '선관위 확인 중'
                  : hold
                    ? '확인할 표 ' + hold + '장'
                    : !valid
                      ? total === expected
                        ? '유효표 없음'
                        : '첫 유효표 대기'
                      : gap
                        ? fmt(gap) + '표 차'
                        : '동점';
    let title = '',
      sub = '',
      mode = 'counting';
    if (win) {
      mode = 'win';
      title = '기호 ' + numbers[idx] + '번 팀 당선';
    } else if (intro) {
      mode = 'announce';
      title = '당선 팀 발표';
    } else if (ready) {
      mode = 'ready';
      title = '개표 시작 대기';
      $('#standby strong').textContent = d.title || '학생회 임원 선거';
      const sign = $('#standby .school-sign');
      sign.textContent = d.school || '노안중학교';
      sign.classList.toggle('long',sign.textContent.length > 8);
    } else if (!visible) {
      mode = d.paused ? 'pause' : 'review';
      title = d.paused
        ? '잠시 멈춤'
        : d.phase === 'checking'
          ? '표를 다시 세는 중'
          : d.blocked
            ? '집계 확인 중'
            : '최종 확인 중';
    } else if (hold) {
      mode = 'pause';
      title = '따로 둔 표 확인 중';
    } else if (event === 'turn' && gap) {
      mode = 'turn';
      title = '기호 ' + numbers[idx] + '번 역전';

    } else if (valid && !gap) {
      mode = 'tie';
      title = '동점';
      sub = '각 ' + fmt(a) + '표';
    } else if (!total || event === 'start') {
      mode = 'start';
      title = '개표 시작';
    } else if (event) {
      mode = event;
      title =
        { quarter: '25% 개표', half: '절반 개표', late: '개표 막바지', five: '5장 남음', ten: '10장 남음' }[
          event
        ] || '';
    } else if (left <= 5 && expected >= 10) {
      title = left + '장 남음';
    }
    host.dataset.phase = d.phase;
    host.classList.toggle('tv-final', win);
    host.classList.toggle('tv-hold', !visible);
    stage.dataset.mode = mode;
    stage.dataset.wide = String(numbers[idx]).length === 2 ? 'yes' : 'no';
    stage.toggleAttribute('data-win', win);
    const hiddenScores = !visible && !ready;
    stage.toggleAttribute('data-check', hiddenScores);
    stage.dataset.total = String(total);
    const school = d.school || '노안중학교';
    const election = d.title || '학생회 임원 선거';
    const name = $('#mast strong');
    const caption = ready ? '개표 시작 전' : school;
    name.textContent = caption;
    name.classList.toggle('long-title', caption.length > 14);
    $('#chip').textContent = !ready && (win || hiddenScores || election !== '학생회 임원 선거') ? election : '';
    signal();
    const complete = expected > 0 && total === expected;
    const awaiting = (d.sealed || d.phase === 'review') && !d.paused && !d.blocked;
    flag.textContent = win ? '두 팀 모두에게 박수를 보내 주세요' : '';
    stage.toggleAttribute('data-audit', awaiting && hiddenScores);
    $('#confirm strong').textContent = !hiddenScores ? '' : intro ? '선관위 확인 완료'
      : d.sealed ? (hold ? '따로 둔 표 확인 중' : fmt(total) + '장 개표 완료')
      : awaiting ? '선관위 최종 확인 중' : title;
    $('#confirm span').textContent = !hiddenScores ? '' : intro ? '잠시 후 결과를 공개합니다'
      : d.paused ? '선관위가 확인하는 동안 개표를 잠시 멈춥니다'
      : d.sealed ? '선관위가 확인한 뒤 결과를 발표합니다'
      : awaiting && complete ? '투표지 수와 개표 결과를 대조하고 있어요'
      : '선관위가 집계를 확인하고 있습니다';
    // From the last paper through verification, clear scores in both the
    // projector and portrait summary. The private committee still sees totals.
    if (visible && !hold && mode==='counting' && gap && left && !title)
      title = '기호 ' + numbers[idx] + '번 선두';
    const call = hiddenScores && !intro ? '' : title || (visible && !hold ? '개표 중' : '');
    if (!sub && visible && !win && !hold && gap && left) sub = fmt(gap) + '표 차';
    headline(call, sub, win, win ? teams[idx] : null);
    const result = $('#result');
    result.replaceChildren();
    result.classList.toggle('compact', win && (total >= 1000 || numbers.some(n => n > 9)));
    if (win) {
      // Shares use valid ballots only. Keep both teams on screen through the closing bow.
      [a, b].forEach((n, i) => {
        const line = part(result, 'div');
        line.className = 'tally-team' + (idx === i ? ' elected' : '');
        part(line, 'b', '기호 ' + numbers[i] + '번');
        part(line, 'strong', fmt(n) + '표');
        part(line, 'em', percent(i));
        if (idx === i) part(line, 'small', '당선');
      });
      const totals = part(result, 'div');
      totals.className = 'tally-total';
      part(totals, 'b', '총 ' + fmt(total) + '장');
      part(totals, 'small', '유효 ' + fmt(valid) + '표　무효 ' + fmt(bad) + '표');
    }
    const summary = $('.rink-summary');
    const overview = document.createDocumentFragment();
    part(
      overview,
      'strong',
      (win || intro || !visible ? title : status) +
        (expected ? '　' + fmt(total) + ' / ' + fmt(expected) + '장' : '')
    );
    for (let i = 0; i < 2; i++) {
      const tile = tiles[i],
        pts = tile.querySelector('.points'),
        delta = tile.querySelector('.gain');
      const n = i ? b : a;
      const diff =
        fresh &&
        visible &&
        last?.counts &&
        !win &&
        !last.hold &&
        !hold &&
        last.expected === expected &&
        last.numbers[i] === numbers[i]
          ? n - last.counts[i]
          : 0;
      const number = '기호 ' + numbers[i] + '번';
      if (diff > 0 && !motion.matches && tile.animate) {
        // Highlight only the credited side. Keep every digit in place.
        tile.animate([
          { boxShadow: 'inset 0 0 0 0 #fff0' },
          { boxShadow: 'inset 0 .42cqw 0 #fff, inset 0 2cqw 3cqw -2cqw #fff8',offset:.18 },
          { boxShadow: 'inset 0 .1cqw 0 #fff0' },
        ], {duration:550,easing:'ease-out'});
      }
      const share = percent(i);
      const badge = tile.querySelector('.stats strong');
      if (badge.textContent !== number) {
        badge.replaceChildren('기호 ');
        part(badge, 'b', numbers[i]);
        badge.append('번');
      }
      roster(tile.querySelector('.members'), teams[i]);
      pts.classList.toggle('lane-num', visible);
      pts.replaceChildren();
      pts.dataset.digits = visible ? String(n).length : 0;
      if (visible) {
        pts.textContent = n;
        part(pts, 'span', '표');
      }
      if (fresh || !visible || win) {
        delta.hidden = !diff || motion.matches;
        if (delta.hidden) delta.textContent='';
        clearTimeout(delta.timer);
        if (!delta.hidden) {
          delta.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff);
          delta.classList.toggle('corrected', diff < 0);
          animate(
            delta,
            [
              { opacity: 0, translate: '0 .65cqw', scale: '.74' },
              { opacity: 1, translate: '0 -.15cqw', scale: '1.1', offset: 0.45 },
              { opacity: 1, translate: '0 0', scale: '1' },
            ],
            305
          );
          delta.timer = setTimeout(() => (delta.hidden = true), 1000);
          animate(pts, [{ translate: '0 .45cqw' }, { translate: '0 0' }], 245);
        }
      }
      const line = part(overview, 'div');
      const heading = part(line, 'b', number);
      if (visible) {
        part(heading, 'strong', fmt(n) + '표');
        if (share) part(heading, 'span', '득표율 ' + share);
      }
      if (win && idx === i) line.classList.add('elected');
      teams[i].forEach((name, j) => {
        const member = part(line, 'small');
        part(member, 'span', roles[j]);
        member.append(name);
      });
    }
    // One paper is one team, including invalid papers in the overall count.
    // Keep the number slots steady when the remaining count falls below ten.
    const counted = $('#count'), remaining = $('#ratio');
    counted.replaceChildren();
    remaining.replaceChildren();
    if (!expected || ready) {
      counted.textContent = ready ? '잠시 후 개표를 시작합니다' : '개표 준비';
    } else {
      $('#meter').style.setProperty('--places', String(fmt(expected).length));
      counted.append('개표 ');
      part(counted, 'b', fmt(total));
      counted.append(' / ');
      part(counted, 'span', fmt(expected) + '장');
      if (!complete || hold) {
        remaining.append(complete ? '확인할 표 ' : '남은 표 ');
        part(remaining, 'b', fmt(complete ? hold : left));
        remaining.append('장');
      }
    }
    $('#bad').textContent = visible ? '무효 ' + fmt(bad) + '표' : '';
    if (visible && bad) part(overview, 'p', '무효 ' + fmt(bad) + '표');
    summary.replaceChildren(overview);
    $('#track div').style.transform = 'scaleX(' + ratio + ')';
    $('#track').style.setProperty('--marks', Math.min(100, expected || 1));
    $('.vs-index').textContent = win ? '선관위 최종 확인' : visible ? '한 팀에 한 표' : status;
    track?.update({
      mode,
      numbers,
      expected,
      total,
      counts: visible ? d.counts : null,
      finish: d.sealed && !hold && d.beat === 'close',
      releaseSeconds,
      cue: fresh && (event==='turn' ? d.turned : event===d.beat) ? event : '',
      newEvent: fresh && !!event && (event !== 'turn' || d.turned),
    });
    fit();
  }
  function result(e) {
    intro = !!e.detail;
    releaseSeconds = e.detail?.duration || 0;
    if (!intro && display?.final) render();
  }
  host.addEventListener('result-intro', result);
  let hideTools;
  function tools(e) {
    if (!document.fullscreenElement) return;
    if (e.type === 'keydown' && e.key !== 'Tab') return;
    host.classList.add('tools-visible');
    clearTimeout(hideTools);
    hideTools = setTimeout(() => host.classList.remove('tools-visible'), 2300);
  }
  function fullscreen() {
    if (document.fullscreenElement === host) {
      $('.vs-full').blur();
      host.classList.remove('tools-visible');
    }
  }
  host.addEventListener('pointermove', tools);
  host.addEventListener('pointerdown', tools);
  document.addEventListener('keydown', tools);
  document.addEventListener('fullscreenchange', fullscreen);
  const watch = new ResizeObserver(fit);
  watch.observe(stage);
  document.fonts?.ready.then(fit);
  return {
    update(next) {
      clearTimeout(timer);
      last = display;
      display = next;
      // Another ballot for the same leader should update the numbers immediately
      // without cutting the overtake short. Ties, corrections and holds take priority.
      const now = performance.now(),
        c = next.count,
        p = last?.count;
      const keepTurn =
        now < passUntil &&
        c &&
        p &&
        !c.hold &&
        c.a >= p.a &&
        c.b >= p.b &&
        (c.a - c.b) * (p.a - p.b) > 0 &&
        c.expected === p.expected &&
        c.total < next.expected;
      if (next.turned) passUntil = now + 2650;
      else if (!keepTurn) passUntil = 0;
      const event =
        next.turned || keepTurn
          ? 'turn'
          : next.beat === 'close'
            ? ''
            : next.beat || (next.count && last?.count?.total === 0 && next.total === 1 ? 'start' : '');
      render(event, true);
      if (last?.phase === 'ready' && next.phase === 'counting' && next.count?.total === 0) track?.openFilm();
      if (event) timer = setTimeout(() => render(), event === 'turn' ? Math.max(0, passUntil - now) : 2100);
    },
    refresh() {
      track?.refresh();
    },
    connection(lost) {
      signal();
      track?.connection(lost);
    },
    destroy() {
      dead = true;
      clearTimeout(timer);
      clearTimeout(hideTools);
      watch.disconnect();
      host.removeEventListener('pointermove', tools);
      host.removeEventListener('pointerdown', tools);
      document.removeEventListener('keydown', tools);
      document.removeEventListener('fullscreenchange', fullscreen);
      for (const tile of tiles) clearTimeout(tile.querySelector('.gain').timer);
      host.removeEventListener('result-intro', result);
      track?.destroy();
      host.classList.remove('rink', 'tv', 'tv-final', 'tv-hold');
    },
  };
};
