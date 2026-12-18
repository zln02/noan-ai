/* The public app carries no recordings. A classroom can connect files to
   the projector browser. Audio never enters the channel, QR or network. */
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
const booth = typeof document !== 'undefined' && location.hostname === '127.0.0.1'
  ? document.currentScript?.dataset : null;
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
function voiceClip(key, count, recordings) {
  if (key === 'turn' && count && count.a !== count.b) {
    const n = count.numbers?.[count.a > count.b ? 0 : 1];
    if ((n===1 || n===2) && recordings?.has('pass'+n)) return 'pass'+n;
  }
  return key;
}

// Replace or clear the entire sound kit atomically. Do not persist channel
// details, candidate names, file paths or the selection from another window.
async function soundStore(value) {
  const db = await new Promise((resolve,reject) => {
    const req = indexedDB.open('vote-display-music',1);
    req.onupgradeneeded = () => req.result.createObjectStore('audio');
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error('storage blocked'));
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve,reject) => {
      const read = value === undefined;
      const tx = db.transaction('audio', read ? 'readonly' : 'readwrite');
      const store = tx.objectStore('audio');
      if (!read) store.delete('v1');
      const req = read ? store.get('kit') : value ? store.put(value,'kit') : store.delete('kit');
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
      <h2>방송 소리</h2>
      <button type="button" class="air-close" aria-label="소리 설정 닫기">×</button>
      <p class="air-source" role="status" hidden></p>
      <p class="air-track air-feedback" role="status"></p>
      <p class="air-track air-score" role="status"></p>
      <button type="button" class="air-start" hidden>방송 켜기</button>
      <button type="button" class="air-bundle">음성·음악 연결</button>
      <input type="file" class="air-recordings" accept=".mp3,.wav" multiple hidden>
      <p class="air-help">행사 폴더의 음성 33개와 음악 1개를 모두 선택하세요.</p>
      <label class="air-remember"><input type="checkbox" checked> 파일 선택 시 이 브라우저에 저장</label>
      <p class="air-saved"></p>
      <button type="button" class="air-forget" hidden>이 기기에서 소리 지우기</button>
      <button type="button" class="air-silent">소리 없이 시작</button>
      <label><span class="air-label">AI 아나운서</span> <output>85%</output>
        <input type="range" aria-label="AI 아나운서" value="85">
      </label>
      <label>배경음악 <output>44%</output>
        <input type="range" aria-label="배경음악" value="44">
      </label>
      <details class="air-library air-voice">
        <summary>음성이나 음악만 연결하려면</summary>
        <p>같은 버튼으로 음성 15개 또는 33개만 바꾸거나, 행사 음악만 연결할 수 있어요. 음악 파일 이름은 music.mp3 또는 개표방송-음악01.mp3입니다. 사용 허락을 받은 파일만 선택하세요.</p>
        <details><summary>파일 이름과 녹음할 문장</summary>
          <p>MP3 또는 WAV · 파일당 3MB, 15초 이내. 당선 멘트는 “최종 개표 결과입니다”로 시작하고 약 2초 뒤 기호를 읽어 주세요. 두 기호를 꼭 확인하세요.</p>
          <ul></ul>
        </details>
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
  let recordings = null, pack = null, importedBooth = false, busy = false, stored = false;
  let sourceFiles = new Map(), moment = '';
  const licensedVoice = () => importedBooth;
  const source = $('.air-source'), forget = $('.air-forget'), remember = $('.air-remember input');
  const input = $('.air-recordings'), status = $('.air-feedback'), silent = $('.air-silent');
  const saved = $('.air-saved');
  const ready = () => !!recordings || !!pack;
  function sourceInfo(message) {
    source.textContent = message;
    source.hidden = !message;
  }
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
  function reportKit() {
    status.textContent = recordings
      ? (importedBooth ? '조수빈 AI' : '내 녹음') + ' · 음성 ' + recordings.size + '개 연결됨'
      : '음성 미연결';
    saved.textContent = stored && ready() ? '새로고침해도 연결돼요. 공용 기기는 행사 후 지워 주세요.' :
      ready() ? '이 창에서만 재생돼요.' : '파일은 서버로 보내지 않아요.';
    describeMusic();
  }

  function soundFiles(list) {
    const items = new Map();
    for (const file of list) {
      const key = file.name.normalize('NFC') === '개표방송-음악01.mp3' ? 'music' :
        /^([a-z0-9]+)\.(mp3|wav)$/i.exec(file.name)?.[1].toLowerCase();
      if ((!expanded.includes(key) && key !== 'music') || items.has(key))
        throw Error('이름이 다르거나 중복돼요. ' + file.name);
      if (!file.size || file.size > (key === 'music' ? 12000000 : 3000000))
        throw Error('크기를 확인하세요. ' + file.name);
      items.set(key, file);
    }
    if (items.size > Number(items.has('music'))) {
      const extra = [...items.keys()].some(k => k !== 'music' && !voices.includes(k));
      const missing = (extra ? expanded : voices).filter(k => !items.has(k));
      if (missing.length) throw Error('빠진 녹음 · ' + missing.join(', '));
    }
    return items;
  }

  // Decode the entire selection before changing a working kit. Copy the bytes
  // once so a renamed or disconnected drive cannot break a saved broadcast.
  async function connectFiles(items, restore = false) {
    prepareAudio();
    const nextFiles = new Map(sourceFiles);
    const replaceVoice = items.size > Number(items.has('music'));
    const next = replaceVoice ? new Map() : recordings;
    if (replaceVoice) for (const k of expanded) nextFiles.delete(k);
    let musicBuffer = pack;
    for (const [key, file] of items) {
      if (closed) return;
      try {
        const bytes = await file.arrayBuffer();
        nextFiles.set(key, new Blob([bytes]));
        const buffer = await ctx.decodeAudioData(bytes);
        if (buffer.numberOfChannels > 2) throw Error();
        if (key === 'music') {
          if (Math.abs(buffer.duration - cuesheet.victory.end) > .15) throw Error();
          musicBuffer = buffer;
        } else {
          if (buffer.duration < .3 || buffer.duration > 15) throw Error();
          next.set(key, buffer);
        }
      } catch { throw Error('파일과 길이를 확인해 주세요. ' + key + '.mp3'); }
    }
    if (closed) return;
    const chunks = next && [...next.keys()].sort().map(name => nextFiles.get(name));
    const hash = chunks && window.crypto?.subtle &&
      await crypto.subtle.digest('SHA-256', await new Blob(chunks).arrayBuffer());
    const known = hash && boothIds.includes(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join(''));
    if (closed) return;
    let message = '';
    stored = restore;
    if (!restore && !booth?.voice) {
      try {
        await soundStore(remember.checked ? nextFiles : null);
        stored = remember.checked;
      } catch {
        message = '저장할 수 없어 이 창에서만 재생해요. 이전 저장본은 남아 있을 수 있어요.';
      }
    }
    if (closed) return;
    sourceFiles = nextFiles;
    recordings = next;
    importedBooth = !!known;
    pack = musicBuffer;
    sourceInfo(message);
    reportKit();
  }

  // The school launcher only reads fixed files on the same loopback origin.
  async function boothFiles() {
    const keys = [...(booth.extra === 'true' ? expanded : voices)];
    if (booth.music === 'audio/local.mp3') keys.push('music');
    const result = new Map();
    const signal = AbortSignal.timeout(12000);
    for (let i=0; i<keys.length; i+=4) {
      if (closed) return result;
      await Promise.all(keys.slice(i,i+4).map(async key => {
        const url = key === 'music' ? 'audio/local.mp3' : 'booth/' + key + '.mp3';
        const r = await fetch(url,{cache:'no-store', credentials:'omit', redirect:'error', signal});
        if (!r.ok) throw Error();
        result.set(key, await r.blob());
      }));
    }
    return result;
  }

  async function loadKit(list) {
    if (closed || enabled || busy) return;
    busy = true;
    display();
    status.textContent = '방송 소리 확인 중…';
    try {
      const local = !list && booth?.voice === 'clova';
      const items = list ? soundFiles(list) : local ? await boothFiles() : await soundStore();
      if (items?.size && !list && !local) stored = true;
      if (items?.size) await connectFiles(items, !list && !local);
      else reportKit();
    } catch (err) {
      reportKit();
      sourceInfo(list ? err.message + (ready() ? ' · 이전 녹음 유지' : '') :
        '저장한 소리를 열 수 없어요. 행사 폴더에서 다시 연결하세요.');
    } finally {
      busy = false;
      if (!closed) display();
    }
  }
  input.onchange = () => {
    const list = Array.from(input.files);
    input.value = '';
    if (list.length) loadKit(list);
  };
  forget.onclick = async () => {
    if (enabled || busy) return;
    busy = true;
    display();
    try {
      await soundStore(null);
      sourceFiles.clear();
      stored = importedBooth = false;
      recordings = pack = null;
      reportKit();
      sourceInfo('이 브라우저에서 지웠어요. 원본 파일은 그대로예요.');
    } catch { sourceInfo('저장한 소리를 지우지 못했어요. 브라우저 설정을 확인해 주세요.'); }
    finally { busy = false; display(); bundle.focus(); }
  };
  let ctx, bed, mic, track, speech, cueId = 0, enabled = false, offline = false, closed = false;
  let tally = null, line = '', voiceStart = 0;
  let finalPlayed = false, queued = '';
  const usedExtras = new Set();
  const supports = key => !!recordings?.has(key);
  let followTimer, lastSpokeAt = -Infinity;
  let tieTimer, lastBallotAt = -Infinity, lastTieAt = -Infinity;
  let stage = '', current = '';
  const isFinal = () => moment === 'victory';
  const audible = () => enabled && !closed && !offline && !document.hidden && stage !== 'quiet';

  function showPanel(open) {
    panel.hidden = !open;
    mix.setAttribute('aria-expanded', String(open));
    if (open) (enabled ? (recordings ? voice : music) : ready() ? $('.air-start') : bundle).focus();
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
    if (!recordings || !+voice.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    intro.hidden = false;
    host.classList.add('air-opening');
    revealDeadline = performance.now() + 3000;
    revealTimer = setTimeout(() => { endIntro(); display(); }, 3000);
    host.dispatchEvent(new CustomEvent('result-intro',{detail:true}));
  }

  function display() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.disabled = busy;
    const action = busy ? '준비 중' : !ready() ? '소리 연결' : !enabled ? '방송 켜기' : !audible() ? '소리 대기' : '소리 끄기';
    toggle.querySelector('span').textContent = action;
    bundle.disabled = remember.disabled = forget.disabled = busy || enabled;
    silent.hidden = ready() || busy;
    forget.hidden = (!ready() && !stored) || !!booth?.voice || enabled;
    $('.air-help').textContent = enabled ? '소리를 끈 뒤 파일을 바꿀 수 있어요.' : ready() ? '이제 방송 켜기를 누르세요.' : '행사 폴더의 음성 33개와 음악 1개를 모두 선택하세요.';
    $('.air-help').hidden = busy;
    $('.air-start').hidden = !ready() || busy || enabled;
    $('.air-voice').hidden = enabled;
    $('.air-remember').hidden = !!booth?.voice || enabled;
    bundle.textContent = ready() ? '음성·음악 바꾸기' : '음성·음악 연결';
    host.classList.toggle('clova-credit', licensedVoice() && enabled && +voice.value > 0);
    const label = licensedVoice() ? '조수빈 AI' : recordings ? '내 녹음' : pack ? '음악만' : '미연결';
    dock.classList.toggle('booth', ready());
    mix.title = '방송 음량 조절 · ' + label;
    voice.parentElement.hidden = !recordings;
    music.parentElement.hidden = !pack;
    const title = licensedVoice() ? '조수빈 AI' : recordings ? '직접 녹음한 안내 음성' : 'AI 아나운서';
    voice.setAttribute('aria-label',title);
    $('.air-label').textContent = title;
    $('.air-short').textContent = toggle.disabled ? '준비 중' : label;
    caption.querySelector('strong').textContent = label;
    toggle.setAttribute('aria-label', ready() && !enabled ? action + ' · ' + label + (pack && recordings ? ' · 음악' : '') : action);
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
  function describeMusic() {
    $('.air-score').textContent = pack ? '행사 음악 · ' + (track ? cuesheet[track.key].title : '음악 준비됨') : '음악 미연결';
  }

  function prepareAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mic = ctx.createGain(); bed = ctx.createGain();
    mic.gain.value = bed.gain.value = 0;
    mic.connect(ctx.destination); bed.connect(ctx.destination);
  }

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
      if (track?.node === node) { track = null; $('.air-score').textContent = '마무리 음악 종료'; }
    };
    levels();
    node.start(now, cue.start);
    describeMusic();
  }
  async function speak(key) {
    stopVoice();
    if (!audible() || !supports(key) || !+voice.value) return;
    queued = key;
    const id = cueId;
    const clip = voiceClip(key,tally,recordings);
    // Let the final reveal open before scheduling the exact moment of the number.
    const buffer = await Promise.resolve(recordings.get(clip));
    if (!audible() || id !== cueId || !+voice.value) return;
    queued = '';
    if (!buffer) { endIntro(); display(); return warn('안내 음성을 불러오지 못했어요. 방송을 껐다 다시 켜 주세요.'); }
    current = key;
    line = commentary[clip] || commentary[key] || text[key];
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
  $('.air-start').onclick = () => toggle.click();
  silent.onclick = () => {
    showPanel(false);
    host.dispatchEvent(new Event('broadcast-start'));
  };
  toggle.onclick = async () => {
    if (!ready()) { showPanel(panel.hidden); return; }
    showPanel(false);
    notice.hidden = true;
    if (enabled) { enabled = false; silence(); return; }
    try {
      prepareAudio();
      enabled = true;
      display();
      const firstCue = cueId;
      await ctx.resume();
      if (!enabled || closed || firstCue !== cueId) return;
      host.dispatchEvent(new Event('broadcast-start'));
      if (audible() && isFinal()) finalPlayed = true;
      score();
      if (stage !== 'counting') speak(stage);
      else if (tally && tally.total < tally.expected) speak(tally.total ? 'live' : 'start');
    } catch {
      enabled = false; silence();
      warn('소리를 켤 수 없어요. 새로고침 후 방송을 다시 켜 주세요.');
    }
  };
  display();
  loadKit();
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
      sourceFiles.clear(); recordings = pack = null;
    }
  };
};
