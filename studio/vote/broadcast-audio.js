/* Playback is local to this display. Only fixed cues and music are loaded.
   No microphone or speech service. Local voice overrides stay in memory. */
function validTally({a,b,total,expected,hold}) {
  return [a,b,total,expected,hold].every(n => Number.isSafeInteger(n) && n >= 0) &&
    expected > 0 && a+b+hold <= total && total <= expected;
}
function corrected(before, count) {
  return before.expected !== count.expected || count.a < before.a || count.b < before.b ||
    count.total - before.total < count.a + count.b - before.a - before.b ||
    [0,1].some(i => before.numbers?.[i] !== count.numbers?.[i]);
}

/* Announce a new event only on a forward, visible, confirmed count.
   A correction may change the leader, but it isn't a new ballot. */
function createElectionCues() {
  let previous, lead, high, used, lastTurn, lastTie;
  function reset() {
    previous = null;
    lead = high = 0;
    used = new Set();
    lastTurn = lastTie = -Infinity;
  }
  reset();
  function read(snapshot, now) {
    // A last-ballot reversal can accompany "close" on screen. Speak only one cue.
    read.turned = false;
    if (!snapshot) { reset(); return ""; }
    if (!validTally(snapshot)) { previous = null; return ""; }
    const {a,b,total,expected,hold} = snapshot;
    const before = previous;
    const remaining = expected - total;
    const sign = Math.sign(a - b);
    const oldLead = lead;
    previous = snapshot;
    const clean = before && !hold && !before.hold && !corrected(before,snapshot);
    if (clean && total === before.total) return ""; // Polling a tie preserves the last leader.
    const forward = clean && total > high;
    high = Math.max(high,total);
    if (sign || !forward) lead = sign;
    if (!forward) return "";
    const changed = a+b > before.a+before.b;
    read.turned = changed && sign * oldLead < 0;
    if (remaining === 0) return "close";
    const turn = read.turned && (before.a === before.b || now-lastTurn >= 2500);
    const tie = changed && !sign && before.a !== before.b && now-lastTie >= 3500;
    // Prefer a live pass through a tie to a percentage reached on the same ballot.
    if (turn && before.a === before.b) { lastTurn = now; return "turn"; }
    if (tie) { lastTie = now; return "tie"; }
    const marks = [
      ["five",remaining === 5],
      ["ten",expected >= 30 && remaining === 10],
      ["late",total / expected >= .9 && before.total / expected < .9],
      ["half",total / expected > .5 && before.total / expected <= .5],
      ["quarter",total / expected > .25 && before.total / expected <= .25]
    ];
    for (const [key, reached] of marks) {
      if (reached && !used.has(key)) {
        used.add(key);
        return key;
      }
    }
    if (turn) { lastTurn = now; return "turn"; }
    return "";
  }
  return read;
}

// Same offsets as tools/prepare-vote-music.py. This is one local recording,
// not a URL from the channel, its participants, or an external media service.
const boothMusic = typeof document === 'undefined' ? null : document.currentScript?.dataset.music;
// Private, licensed audio is served only by the operator's loopback launcher.
// A URL parameter or a channel cannot change the announcer or the clip source.
const boothVoice = typeof document === 'undefined' ? '' : document.currentScript?.dataset.voice;
const defaultMusic = 'audio/relay.mp3';
const cuesheet = {
  ready:    {title:'개표 준비', start:0,   loop:4,      end:49},
  count:    {title:'개표 중',   start:50,  loop:54.72,  end:128},
  race:     {title:'접전',     start:129, loop:135,    end:191},
  review:   {title:'최종 확인', start:192, loop:196.35, end:218},
  victory:  {title:'당선 · 마무리', start:219, end:275.5}
};

function musicFor(stage, count, previous) {
  if (['win', 'win1', 'win2'].includes(stage)) return 'victory';
  if (stage === 'ready' || stage === 'review') return stage;
  if (stage !== 'counting') return '';
  if (!count || !validTally(count) || count.hold) return 'count';
  const {a,b,total,expected} = count;
  if (total === expected) return 'review';
  // No race music while a ballot is disputed. Keep a margin between
  // entering and leaving a close race so a single vote can't flip it back.
  const margin = previous === 'race' ? 4 : 2;
  return a+b >= Math.min(6,Math.ceil(expected/2)) && total >= expected/2 && Math.abs(a-b) <= margin ? 'race' : 'count';
}

// Keep the original 15-file kit compatible. Optional calls are never mixed
// with another voice, and candidate numbers come from the confirmed tally.
const boothExtra = typeof document !== 'undefined' && document.currentScript?.dataset.extra === 'true';
const commentary = {
  "guide": "여러분의 선택이 전광판에 올라옵니다",
  "first": "첫 표가 나왔습니다!",
  "gap": "두 팀의 격차, 단 한 표입니다.",
  "duel": "한 치 앞도 알 수 없는 접전입니다",
  "equal": "다시 동점입니다!",
  "third": "투표지의 3분의 1을 넘겼습니다",
  "stretch": "투표지 4장 중 3장 이상을 셌습니다",
  "chase": "이번엔 한 표 차로 따라붙습니다!",
  "last": "이제 마지막 한 장입니다.",
  "wait": "선관위 확인을 기다려 주세요",
  "applause": "두 팀 모두에게 큰 박수 부탁드립니다!",
  "thanks": "투표에 참여해 주셔서 고맙습니다",
  "rule": "득표율은 유효표 기준입니다",
  "widen": "표 차이가 조금씩 벌어집니다",
  "narrow": "이제 두 표 차로 좁혀집니다.",
  "pair": "두 펭귄 모두 준비를 마쳤습니다",
  "pass1": "기호 1번, 선두로 올라섭니다!",
  "pass2": "기호 2번, 선두로 올라섭니다!"
};
function extraCall(before, count, used) {
  if (!before || !count || count.hold || before.hold || !validTally(count) ||
      count.total <= before.total || corrected(before,count)) return '';
  const {a,b,total,expected} = count;
  const gap = Math.abs(a-b), oldGap = Math.abs(before.a-before.b);
  const left = expected - total;
  if (!left) return '';
  if (total === 1 && a+b === 1) return 'first';
  if (left === 1 && expected >= 8) return 'last';
  if (expected < 12) return '';
  const reached = n => total >= n && before.total < n;
  const calls = [
    ['guide', total >= 3 && total < expected*.22],
    ['third', reached(Math.floor(expected/3)+1)],
    ['stretch', reached(Math.ceil(expected*.75))],
    ['chase', gap === 1 && oldGap > 1],
    ['gap', gap === 1 && a+b > 3],
    ['narrow', gap === 2 && oldGap > 2],
    ['widen', gap >= 4 && gap > oldGap],
    ['duel', gap <= 2 && a+b >= 8],
    ['rule', a+b > 0 && total > expected*.4 && left > 10]
  ];
  return calls.find(([key,ok]) => ok && !used.has(key))?.[0] || '';
}
const shortCalls = {
  'calls/go':'개표를 시작합니다!',
  'calls/tie':'두 팀, 동점입니다!',
  'calls/turn1':'기호 1번, 역전입니다!',
  'calls/turn2':'기호 2번, 역전입니다!',
  'calls/sprint':'이제 남은 투표지는 다섯 장입니다.'
};
function voiceClip(key, count, recordings) {
  if (recordings) {
    if (key === 'turn' && count && count.a !== count.b) {
      const n = count.numbers?.[count.a > count.b ? 0 : 1];
      if ((n===1 || n===2) && recordings.has?.('pass'+n)) return 'pass'+n;
    }
    return key;
  }
  if (commentary[key]) return 'calls/' + key;
  if (key === 'turn' && count && count.a !== count.b) {
    const number = count.numbers?.[count.a > count.b ? 0 : 1];
    return number === 1 || number === 2 ? 'calls/turn' + number : 'turn';
  }
  return ({start:'calls/go',tie:'calls/tie',five:'calls/sprint'})[key] || key;
}

// Keep only a music file, never channel details. If browser storage is
// unavailable the selected file still plays for the current session.
async function musicStore(value) {
  const db = await new Promise((resolve,reject) => {
    const req = indexedDB.open('vote-display-music',1);
    req.onupgradeneeded = () => req.result.createObjectStore('audio');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction('audio',value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('audio');
      const req = value === undefined ? store.get('v1') : value ? store.put(value,'v1') : store.delete('v1');
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

window.createBroadcastAudio = function (host) {
  const $ = selector => host.querySelector(selector);
  const dock = document.createElement('div');
  dock.className = 'air-dock';
  dock.innerHTML = `
    <button type="button" class="air-toggle" aria-pressed="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z"/>
        <path class="air-off" d="m16 10 5 5m0-5-5 5"/>
        <path class="air-on" d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>
      </svg><span>방송 켜기</span><span class="air-short">AI 음성</span>
    </button>
    <button type="button" class="air-mix" aria-label="방송 음량 조절" aria-expanded="false" aria-controls="air-panel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>
      </svg>
    </button>
    <section id="air-panel" aria-label="방송 음량" hidden>
      <h2>방송 음량</h2>
      <button type="button" class="air-close" aria-label="음량 조절 닫기">×</button>
      <p class="air-source" role="status" hidden></p>
      <button type="button" class="air-bundle">음성·음악 한 번에 연결</button>
      <p class="air-track air-feedback" role="status">기본 AI 음성</p>
      <p>전용 파일이 있다면 방송을 켜기 전에 음성과 음악을 함께 선택하세요. 이 창에서만 재생돼요.</p>
      <label><span class="air-label">AI 아나운서</span> <output>85%</output>
        <input type="range" aria-label="AI 아나운서" value="85">
      </label>
      <label>배경음악 <output>44%</output>
        <input type="range" aria-label="배경음악" value="44">
      </label>
      <div class="air-library">
        <p class="air-track" role="status"></p>
        <input type="file" accept="audio/mpeg,.mp3" class="air-file" hidden>
        <button type="button" class="air-pick">음악 파일 선택</button>
        <button type="button" class="air-remove" hidden>기본 음악으로</button>
      </div>
      <p>음량을 0%로 내리면 그 소리만 꺼져요. ‘음악 파일 선택’으로 바꾼 음악은 이 브라우저에 저장해요.</p>
      <details class="air-library air-voice">
        <summary>직접 녹음한 안내 음성 쓰기</summary>
        <p>방송을 끄고 직접 녹음했거나 앱에서 쓸 수 있는 파일을 골라 주세요. 새로고침하면 기본 음성으로 돌아가요.</p>
        <details><summary>파일 이름과 녹음할 문장</summary>
          <p>MP3 또는 WAV · 파일당 3MB, 15초 이내. 당선 멘트는 “최종 개표 결과입니다”로 시작하고 약 2초 뒤 기호를 읽어 주세요. 두 기호를 꼭 확인하세요.</p>
          <ul></ul>
        </details>
        <input type="file" class="air-recordings" accept=".mp3,.wav" multiple hidden>
        <button type="button" class="air-import">녹음 15개 또는 33개 선택</button>
        <button type="button" class="air-reset" hidden>기본 음성으로</button>
      </details>
    </section>`;
  $('.vs-full').before(dock);
  const caption = document.createElement('div');
  caption.className = 'air-caption';
  caption.hidden = true;
  caption.innerHTML = '<b><i></i><i></i><i></i><i></i></b><strong>AI 음성</strong><span></span>';
  $('.vs-index').after(caption);
  const toggle = $('.air-toggle'), mix = $('.air-mix'), panel = $('#air-panel');
  const [voice, music] = dock.querySelectorAll('input[type=range]');
  const text = {
    tie:'두 팀이 동점입니다', turn:'선두가 바뀌었습니다',
    ten:'10장 남았습니다', five:'5장 남았습니다', close:'모든 표를 셌습니다. 선관위 확인을 기다립니다',
    quarter:'개표율이 25%를 넘었습니다',
    ready:'잠시 후 개표가 시작됩니다', start:'지금부터 개표를 시작합니다',
    live:'실시간 개표 현장입니다', half:'개표가 절반을 넘어섰습니다',
    late:'개표가 막바지에 접어들었습니다', review:'개표 결과를 최종 확인하고 있습니다',
    win1:'기호 1번 팀의 당선이 확정됐습니다', win2:'기호 2번 팀의 당선이 확정됐습니다', win:'당선 팀이 확정됐습니다'
  };
  const files = new Map();
  let recordings = null, studioKit = null;
  let importedBooth = false;
  const licensedVoice = () => recordings ? importedBooth : !!studioKit;
  const localVoice = boothVoice === 'clova' && location.hostname === '127.0.0.1';
  const source = $('.air-source');
  function sourceInfo(message) {
    source.textContent = message;
    source.hidden = !message;
  }
  const defaultName = () => studioKit ? '클로바더빙 · 조수빈 AI' : '기본 AI 음성';
  if (boothVoice === 'missing') sourceInfo('전용 녹음을 찾지 못해 기본 음성을 사용해요.');
  async function prepareVoices() {
    if (!localVoice || studioKit || recordings) return;
    toggle.disabled = true;
    const target = boothExtra ? expanded : voices;
    sourceInfo('클로바더빙 음성 '+target.length+'개 확인 중…');
    display();
    try {
      prepareAudio();
      // One small batch at a time keeps the opening film and fonts responsive.
      const next = new Map();
      const signal = AbortSignal.timeout(5200);
      for (let i=0; i<target.length; i+=3) {
        if (closed) return;
        await Promise.all(target.slice(i,i+3).map(async key => {
          const url = 'booth/' + key + '.mp3';
          const options = {cache:'no-store', credentials:'omit', redirect:'error', signal};
          const res = await fetch(url, options).catch(() => fetch(url, options));
          if (!res.ok) throw Error();
          const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
          if (!(buffer.duration >= .3 && buffer.duration <= 15)) throw Error();
          next.set(key, buffer);
        }));
      }
      if (closed) return;
      studioKit = next;
      sourceInfo('네이버 클로바더빙 · 조수빈 AI · '+studioKit.size+'개 준비 완료');
      status.textContent = defaultName();
    } catch {
      sourceInfo('전용 녹음을 모두 열 수 없어 기본 음성을 사용해요.');
    } finally {
      if (!closed) { toggle.disabled = false; display(); }
    }
  }
  const choose = $('.air-import'), resetVoice = $('.air-reset');
  const input = $('.air-recordings'), status = $('.air-feedback');
  const voices = Object.keys(text);
  const expanded = voices.concat(Object.keys(commentary));
  const bundle = $('.air-bundle');
  // Only show the Clova credit for a known booth set. No recording is uploaded.
  const boothIds = ["fd739c4dfb8f53abd45f2740c5a4568f82e2aea9e0f14cfb4873f59e7b8eecaa", "be94f46968949b12b4af31c4d726f6b16f8c17e07011ba5babba437055c1704f"];
  bundle.onclick = () => input.click();
  for (const key of voices) {
    const li = document.createElement('li');
    li.textContent = key + '.mp3 · ' + text[key];
    $('.air-voice ul').append(li);
  }
  // Verify the full set before switching. Never change an active broadcast.
  choose.onclick = () => input.click();
  resetVoice.onclick = () => {
    recordings = null; importedBooth = false;
    if (!studioKit) sourceInfo('');
    status.textContent = defaultName();
    if (studioKit) sourceInfo('네이버 클로바더빙 · 조수빈 AI · '+studioKit.size+'개 준비 완료');
    display();
    choose.focus();
  };
  input.onchange = async () => {
    const list = Array.from(input.files);
    input.value = '';
    if (enabled || closed || toggle.disabled || !list.length) return;
    toggle.disabled = bundle.disabled = choose.disabled = resetVoice.disabled = true;
    $('.air-pick').disabled = remove.disabled = true;
    const next = new Map();
    let filename = '';
    status.textContent = '녹음 확인 중…';
    try {
      const items = new Map();
      for (const file of list) {
        const match = /^([a-z0-9]+)\.(mp3|wav)$/i.exec(file.name);
        const key = match?.[1].toLowerCase();
        if ((!expanded.includes(key) && key !== 'music') || items.has(key)) {
          status.textContent = '이름이 다르거나 중복돼요. ' + file.name;
          return;
        }
        items.set(key, file);
      }
      const soundtrack = items.get('music');
      items.delete('music');
      const all = Array.from(items.keys()).some(k => !voices.includes(k)) ? expanded : voices;
      const missing = all.filter(key => !items.has(key));
      if (missing.length) {
        status.textContent = '빠진 녹음 · ' + missing.join(', ');
        return;
      }
      prepareAudio();
      for (const [key,file] of items) {
        if (closed) return;
        filename = file.name;
        if (!file.size || file.size > 3000000) throw Error();
        const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
        if (buffer.duration < .3 || buffer.duration > 15 || buffer.numberOfChannels > 2) throw Error();
        next.set(key,buffer);
      }
      const chunks = Array.from(items.keys()).sort().map(name => items.get(name));
      const fingerprint = window.crypto?.subtle && await crypto.subtle.digest('SHA-256',await new Blob(chunks).arrayBuffer());
      const known = fingerprint && boothIds.includes(Array.from(new Uint8Array(fingerprint), v=>v.toString(16).padStart(2,'0')).join(''));
      let soundtrackBuffer;
      if (soundtrack) {
        filename = soundtrack.name;
        soundtrackBuffer = await decodeMusic(soundtrack);
      }
      if (!closed) {
        if (soundtrackBuffer) {
          revision++;
          boothPack = null;
          selected = temporary = true;
          pack = soundtrackBuffer;
          describeMusic();
        }
        recordings = next;
        importedBooth = !!known;
        sourceInfo(known ? '네이버 클로바더빙 · 조수빈 AI' : '직접 선택한 안내 음성을 사용해요.');
        status.textContent = '녹음 '+next.size+'개 연결됨'+(soundtrack ? ' · 음악 연결됨' : '')+' · 이번 화면만';
      }
    } catch {
      status.textContent = '파일과 길이를 확인해 주세요. ' + filename;
    } finally {
      if (!closed) {
        toggle.disabled = false;
        $('.air-pick').disabled = remove.disabled = false;
        if (recordings !== next) status.textContent += recordings || studioKit ? ' · 이전 녹음 유지' : ' · 기본 음성 유지';
        display();
      }
    }
  };
  let ctx, bed, mic, track, speech, cueId = 0, enabled = false, offline = false, closed = false;
  let tally = null, line = '', voiceStart = 0;
  let finalPlayed = false, queued = '';
  const usedExtras = new Set();
  const supports = key => !(recordings || studioKit) || (recordings || studioKit).has(key);
  let followTimer, lastSpokeAt = -Infinity;
  let tieTimer, lastBallotAt = -Infinity, lastTieAt = -Infinity;
  let stage = '', current = '';
  const isFinal = () => moment === 'victory';
  const audible = () => enabled && !closed && !offline && !document.hidden && stage !== 'quiet';

  function showPanel(open) {
    panel.hidden = !open;
    mix.setAttribute('aria-expanded', String(open));
    if (open) { voice.focus(); restoreMusic(); }
  }
  function outside(e) { if (!dock.contains(e.target)) showPanel(false); }
  function escape(e) {
    if (e.key === 'Escape' && !panel.hidden) { showPanel(false); mix.focus(); }
  }
  mix.onclick = () => showPanel(panel.hidden);
  $('.air-close').onclick = () => { showPanel(false); mix.focus(); };
  host.addEventListener('pointerdown', outside);
  host.addEventListener('focusin', outside);
  host.addEventListener('keydown', escape);

  // Only a live transition to an approved result gets an intro. It never
  // delays the result on initial load, with sound off, or with reduced motion.
  const intro = document.createElement('div');
  intro.className = 'air-reveal';
  intro.hidden = true;
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = '<i></i><strong>선관위 최종 확인</strong><b>당선 팀 발표</b><i></i>';
  host.append(intro);
  let revealTimer, revealDeadline;
  function endIntro() {
    clearTimeout(revealTimer);
    if (intro.hidden) return;
    intro.hidden = true;
    host.classList.remove('air-opening');
    host.dispatchEvent(new CustomEvent('result-intro',{detail:false}));
  }
  // The podium wipe takes 240 ms to cross the title. Start it just
  // before the number in the booth recordings (at 2.49 s).
  const resultLeadMs = () => licensedVoice() ? 2250 : 1950;
  function reveal() {
    if (!+voice.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    intro.hidden = false;
    host.classList.add('air-opening');
    revealDeadline = performance.now() + 3000;
    revealTimer = setTimeout(() => { endIntro(); display(); }, 3000);
    host.dispatchEvent(new CustomEvent('result-intro',{detail:true}));
  }

  function display() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.querySelector('span').textContent = !enabled ? '방송 켜기' : !audible() ? '소리 대기' : '소리 끄기';
    bundle.disabled = choose.disabled = resetVoice.disabled = enabled || toggle.disabled;
    host.classList.toggle('clova-credit', licensedVoice() && enabled && +voice.value > 0);
    resetVoice.hidden = !recordings;
    const label = licensedVoice() ? '조수빈 AI' : recordings ? '내 녹음' : 'AI 음성';
    dock.classList.toggle('booth', !!boothVoice && !recordings);
    mix.title = '방송 음량 조절 · ' + label;
    const title = licensedVoice() ? '조수빈 AI' : recordings ? '직접 녹음한 안내 음성' : 'AI 아나운서';
    voice.setAttribute('aria-label',title);
    $('.air-label').textContent = title;
    $('.air-short').textContent = toggle.disabled ? '준비 중' : label;
    caption.querySelector('strong').textContent = label;
    toggle.setAttribute('aria-label', enabled ? '방송 소리 끄기' : '방송 켜기 · ' + label + '과 배경음악');
    dock.classList.toggle('on-air', enabled);
    caption.hidden = !current || !+voice.value;
    caption.querySelector('span').textContent = intro.hidden ? line : '최종 개표 결과입니다';
  }
  function levels() {
    if (!ctx || ctx.state === "closed") return;
    const talking = speech && +voice.value > 0;
    const volume = !audible() ? 0 : music.value / 100 * (isFinal() ? 1.24 : moment === 'review' ? .62 : 1);
    mic.gain.setTargetAtTime(voice.value / 100, ctx.currentTime, .015);
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(volume * (talking ? .31 : 1), ctx.currentTime, !audible() ? .012 : talking ? .045 : .26);
  }
  for (const slider of [voice, music]) slider.oninput = () => {
    slider.parentNode.querySelector('output').textContent = slider.value + '%';
    if (slider === voice && !+voice.value) stopVoice();
    levels(); display();
  };

  function stopVoice() {
    clearTimeout(followTimer);
    clearTimeout(tieTimer);
    queued = '';
    endIntro();
    cueId++;
    if (speech) {
      const old = speech;
      old.onended = null;
      // Avoid a click if a new ballot interrupts the previous announcement.
      old.envelope.gain.setTargetAtTime(0, ctx.currentTime, .009);
      old.stop(ctx.currentTime + .045);
      speech = null;
    }
    current = line = '';
    levels(); display();
  }
  function silence() {
    fadeOut(.025);
    describeMusic();
    stopVoice();
  }
  function warn(message) {
    notice.hidden = false;
    notice.textContent = message;
  }
  const notice = document.createElement('div');
  notice.className = 'air-notice';
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  host.append(notice);

  function load(key) {
    if (recordings || studioKit) return Promise.resolve((recordings || studioKit).get(key));
    if (!files.has(key)) {
      const opts = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ?
        {signal: AbortSignal.timeout(12000)} : {};
      const file = fetch('audio/' + key + '.mp3', opts)
        .then(r => { if (!r.ok) throw Error(); return r.arrayBuffer(); })
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => { files.delete(key); return null; });
      files.set(key, file);
    }
    return files.get(key);
  }
  function playVoice(buffer, delay) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.envelope = ctx.createGain();
    node.connect(node.envelope);
    node.envelope.connect(mic);
    voiceStart = ctx.currentTime + delay;
    node.start(voiceStart);
    return node;
  }
  const scoreStatus = $('.air-library:not(.air-voice) .air-track'), picker = $('.air-file'), remove = $('.air-remove');
  let pack, boothPack, pending, revision = 0, moment = '', selected = false, temporary = false;
  function describeMusic(message) {
    const standard = pack && pack === boothPack ? '현장 음악' : '기본 음악';
    const source = !selected ? standard : temporary ? '선택 음악 (이번 화면만)' : '선택 음악';
    scoreStatus.textContent = message || (pack ?
      source + ' · ' + (track ? cuesheet[track.key].title : '음악 준비됨') : '기본 음악 준비 중…');
    remove.hidden = !selected;
    $('.air-pick').textContent = selected ? '파일 바꾸기' : '음악 파일 선택';
  }

  function prepareAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mic = ctx.createGain(); bed = ctx.createGain();
    mic.gain.value = bed.gain.value = 0;
    mic.connect(ctx.destination); bed.connect(ctx.destination);
  }

  async function decodeMusic(file) {
    if (file.size > 12000000) throw Error();
    prepareAudio();
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
    if (Math.abs(decoded.duration - cuesheet.victory.end) > .15) throw Error();
    return decoded;
  }
  // undefined restores this browser, null explicitly returns to the default.
  async function selectMusic(file) {
    const version = ++revision;
    const stale = () => closed || version !== revision;
    let decoded, message;
    boothPack = null;
    if (file) {
      try { decoded = await decodeMusic(file); }
      catch {
        if (stale()) return;
        message = '개표방송-음악01.mp3 파일을 선택해 주세요.';
        if (pack) return describeMusic(message);
      }
    }
    const remember = !!decoded;
    if (!decoded && file !== null) {
      try {
        const stored = await musicStore();
        if (stored && !stale()) decoded = await decodeMusic(stored);
      } catch { /* Storage may be unavailable or contain an old pack. */ }
    }
    const local = !!decoded;
    for (const url of new Set([boothMusic,defaultMusic])) {
      if (!url || decoded || stale()) continue;
      try {
        const response = await fetch(url);
        if (response.ok && !stale()) {
          decoded = await decodeMusic(await response.blob());
          if (url === boothMusic) boothPack = decoded;
        }
      } catch { /* Try the bundled pack. Voice also works without music. */ }
    }
    if (stale()) return;
    if (!decoded) return describeMusic('기본 음악을 불러오지 못했어요. 음악 파일을 선택할 수 있어요.');
    if (track && !isFinal()) fadeOut(.2);
    pack = decoded;
    selected = local;
    temporary = false;
    if (!isFinal()) score();
    describeMusic(message);
    if (remember) {
      try { await musicStore(file); }
      catch { if (!stale()) { temporary = true; describeMusic(); } }
    }
  }
  function changeMusic(file) {
    const task = pending = selectMusic(file);
    return task.finally(() => { if (pending === task) pending = null; });
  }
  $('.air-pick').onclick = () => picker.click();
  picker.onchange = () => {
    const file = picker.files[0];
    picker.value = '';
    if (file) changeMusic(file);
  };
  remove.onclick = async () => {
    fadeOut(.2);
    pack = null;
    selected = false;
    describeMusic();
    const restored = changeMusic(null);
    const version = revision;
    try { await musicStore(null); }
    catch {
      await restored;
      if (!closed && version === revision) describeMusic('저장한 음악을 지우지 못했어요. 브라우저 설정을 확인해 주세요.');
    }
  };
  function restoreMusic() {
    if (!pack && !pending) changeMusic();
  }
  describeMusic();

  function fadeOut(seconds) {
    if (!track) return;
    const {node, gain} = track;
    const now = ctx.currentTime;
    const level = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, now + seconds);
    node.stop(now + seconds + .01);
    track = null;
  }

  function score() {
    if (!audible() || !pack || !moment || track?.key === moment) return;
    const change = !!track;
    const final = moment === 'victory';
    const cue = cuesheet[moment];
    const now = ctx.currentTime;
    fadeOut(final ? .28 : .85);
    const node = ctx.createBufferSource(), bus = ctx.createGain();
    node.buffer = pack;
    node.loop = !final;
    if (node.loop) {
      node.loopStart = cue.loop;
      node.loopEnd = cue.end;
    }
    node.connect(bus);
    bus.connect(bed);
    bus.gain.setValueAtTime(0,now);
    bus.gain.linearRampToValueAtTime(1,now + (change && !final ? .85 : .09));
    track = {key:moment,node,gain:bus.gain};
    node.onended = () => {
      node.disconnect(); bus.disconnect();
      if (track?.node === node) { track = null; describeMusic('마무리 음악 종료'); }
    };
    levels();
    node.start(now, cue.start);
    describeMusic();
  }
  async function speak(key) {
    stopVoice();
    if (!audible() || !key || !+voice.value) return;
    queued = key;
    const id = cueId;
    const clip = voiceClip(key,tally,recordings || studioKit);
    const buffer = await load(clip);
    if (!audible() || id !== cueId || !+voice.value) return;
    queued = '';
    if (!buffer) { endIntro(); display(); return warn('안내 음성을 불러오지 못했어요. 방송을 껐다 다시 켜 주세요.'); }
    current = key;
    line = shortCalls[clip] || commentary[clip] || commentary[key] || text[key];
    lastSpokeAt = performance.now();
    if (commentary[key]) usedExtras.add(key);
    const delay = pack && +music.value ? (key === 'ready' ? 1.95 : isFinal() ? .65 : .12) : .12;
    speech = playVoice(buffer, delay);
    if (isFinal() && !intro.hidden) {
      clearTimeout(revealTimer);
      revealTimer = setTimeout(() => { endIntro(); display(); },
        Math.min(delay * 1000 + resultLeadMs(), revealDeadline - performance.now()));
    }
    speech.onended = () => {
      if (id !== cueId) return;
      speech = null; current = line = '';
      const follow = {ready:'pair',close:'wait',win1:'applause',win2:'applause',win:'applause',applause:'thanks'}[key];
      if (follow && supports(follow)) {
        const from = stage;
        followTimer = setTimeout(() => {
          if (!audible() || id !== cueId || stage !== from || speech || queued) return;
          if (key==='close' && (!tally || tally.total!==tally.expected)) return;
          speak(follow);
        },key==='close'?5800:1750);
      }
      endIntro();
      levels(); display();
    };
    levels();
    if (delay > .5 && +music.value) {
      // Let the opening or victory sting land before ducking the music.
      bed.gain.setValueAtTime(music.value / 100 * 1.25, ctx.currentTime);
      bed.gain.setTargetAtTime(music.value / 100 * .29, ctx.currentTime + delay - .17, .04);
    }
    display();
  }

  function update(next, ratio, beat, count) {
    const prev = stage, before = tally;
    stage = next;
    moment = musicFor(stage,count,moment);
    tally = stage === 'counting' && count && validTally(count) && !count.hold ? count : null;
    if (stage === 'ready' && prev !== stage) usedExtras.clear();
    if (stage === 'quiet') { silence(); return; }
    if (!isFinal()) finalPlayed = false;
    if (!audible()) return;
    if (stage !== prev) {
      lastTieAt = lastBallotAt = -Infinity;
      if (prev.startsWith('win')) silence();
      score();
      if (isFinal()) { finalPlayed = true; speak(stage); reveal(); }
      else if (stage !== 'counting') speak(stage);
      else if (prev === 'ready' && tally && ratio < 1) speak('start');
      else stopVoice();
      return;
    }
    if (stage !== 'counting') return;
    score();
    if (!tally || !before || corrected(before,tally)) {
      clearTimeout(tieTimer);
      clearTimeout(followTimer);
      if (queued || current) stopVoice();
      return;
    }
    const now = performance.now();
    const advanced = count.total > before.total;
    const interval = now - lastBallotAt;
    if (advanced) { lastBallotAt = now; clearTimeout(tieTimer); }
    const cue = queued || current;
    // Let a countdown finish across ordinary ballots, but never start it late.
    const waiting = queued || (speech && ctx.currentTime < voiceStart);
    const sign = Math.sign(count.a-count.b);
    const left = count.expected-count.total;
    const gap = Math.abs(count.a-count.b);
    if ((['tie','equal'].includes(cue) && sign) ||
        (['gap','chase'].includes(cue) && gap!==1) || (cue==='narrow' && gap!==2) ||
        (cue==='widen' && gap<4) || (cue==='duel' && gap>2) || (cue==='last' && left!==1) || (cue==='turn' && sign!==Math.sign(before.a-before.b)) ||
        (waiting && ((cue==='five' && left!==5) || (cue==='ten' && left!==10)))) stopVoice();
    // No backlog. A live pass immediately supersedes the tie, even on the
    // very next ballot. Only a validated stage change may announce a winner.
    if (!advanced) return;
    if (!left) { if (beat === 'close') speak('close'); return; }
    if (beat === 'tie' && !sign) {
      // Totals update immediately. Wait out a fast burst before speaking a tie.
      // A subsequent distinct ballot, hold, correction or phase change cancels it.
      if (now - lastTieAt < 8500 || (speech && current !== 'turn')) return;
      clearTimeout(tieTimer);
      tieTimer = setTimeout(() => {
        if (audible() && tally && tally.total === count.total && tally.a === tally.b &&
            !speech && !queued && +voice.value) {
          lastTieAt = performance.now();
          const again = usedExtras.has('tie') && supports('equal');
          usedExtras.add('tie');
          speak(again ? 'equal' : 'tie');
        }
      }, interval < 620 ? 750 : 160);
      return;
    }
    if ((beat==='turn' && sign) || (beat==='five' && left===5)) {
      speak(beat);
    } else if (!speech && !queued && ['quarter','half','late','ten'].includes(beat)) {
      speak(beat);
    } else if (!speech && !queued && !beat) {
      const call = extraCall(before,count,usedExtras);
      if (call && supports(call) && !usedExtras.has(call) &&
          (call==='first' || call==='last' || now-lastSpokeAt >= 5300)) speak(call);
    }
  }
  // Do not restart the victory sequence on each network poll or tab switch.
  function sync() {
    if (!audible()) { silence(); return; }
    if (!isFinal() || !finalPlayed) score();
    if (isFinal() && !finalPlayed) { finalPlayed = true; speak(stage); }
    display();
  }
  toggle.onclick = async () => {
    showPanel(false);
    notice.hidden = true;
    if (enabled) { enabled = false; silence(); return; }
    try {
      prepareAudio();
      restoreMusic();
      enabled = true;
      display();
      const firstCue = cueId;
      await ctx.resume();
      // The voice must also work with no music or a slow local file.
      if (pending && !pack && (stage === 'ready' || isFinal())) {
        await Promise.race([pending, new Promise(resolve => setTimeout(resolve,1800))]);
      }
      if (!enabled || closed || firstCue !== cueId) return;
      host.dispatchEvent(new Event('broadcast-start'));
      if (audible() && isFinal()) finalPlayed = true;
      score();
      if (stage !== 'counting') speak(stage);
      else if (tally && tally.total < tally.expected) speak(tally.total ? 'live' : 'start');
      // Cache the fixed cues on the display, even when it joins midway.
      if (!recordings && !studioKit) {
        voices.forEach(key => load(voiceClip(key)));
        Object.keys(shortCalls).forEach(load);
        Object.keys(commentary).filter(k=>!k.startsWith('pass')).forEach(k=>load(voiceClip(k)));
      }
    } catch {
      enabled = false; silence();
      warn('소리를 켤 수 없어요. 새로고침 후 방송을 다시 켜 주세요.');
    }
  };
  display();
  prepareVoices();
  document.addEventListener('visibilitychange', sync);
  return {
    update,
    connection(lost) {
      if (offline === lost) return;
      offline = lost;
      sync();
    },
    destroy() {
      closed = true;
      document.removeEventListener('visibilitychange', sync);
      host.removeEventListener('pointerdown', outside);
      host.removeEventListener('focusin', outside);
      host.removeEventListener('keydown', escape);
      silence(); ctx?.close().catch(()=>{});
      files.clear(); recordings = studioKit = null; pack = boothPack = null;
    }
  };
};
