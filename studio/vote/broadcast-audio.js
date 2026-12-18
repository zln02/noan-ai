/* Playback is local to this display. Only fixed cues and music are loaded.
   No microphone or speech service. Local voice overrides stay in memory. */
/* Announce a new event only on a forward, visible, confirmed count.
   A correction may change the leader, but it isn't a new ballot. */
function createElectionCues() {
  let previous, lead, high, used, lastTurn;
  function reset() {
    previous = null;
    lead = high = 0;
    used = new Set();
    lastTurn = -Infinity;
  }
  reset();
  return function read(snapshot, now) {
    if (!snapshot) { reset(); return ""; }
    const {a,b,total,expected,hold} = snapshot;
    const before = previous;
    const remaining = expected - total;
    const sign = Math.sign(a - b);
    const oldLead = lead;
    const forward = before && expected === before.expected && total > before.total &&
      total > high && a >= before.a && b >= before.b && hold === 0;
    previous = snapshot;
    high = Math.max(high,total);
    if (sign || !forward) lead = sign;
    if (!forward || !expected || remaining < 0) return "";
    if (remaining === 0) return "close";
    const marks = [
      ["five",expected >= 15 && remaining === 5],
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
    if (a+b < 6 || a+b === before.a+before.b) return "";
    if (sign && oldLead && sign !== oldLead && now-lastTurn >= 7500) {
      lastTurn = now;
      return "turn";
    }
    if (!sign && before.a!==before.b && !used.has("tie")) {
      used.add("tie");
      return "tie";
    }
    return "";
  };
}

// Same offsets as tools/prepare-vote-music.py. This is one local recording,
// not a URL from the channel, its participants, or an external media service.
const boothMusic = typeof document === 'undefined' ? null : document.currentScript?.dataset.music;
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
  if (!count) return 'count';
  const {a,b,total,expected,hold} = count;
  if (total >= expected && expected > 0) return 'review';
  // No race music while a ballot is disputed. Keep a margin between
  // entering and leaving a close race so a single vote can't flip it back.
  const margin = previous === 'race' ? 4 : 2;
  return !hold && a+b >= 6 && total >= expected/2 && Math.abs(a-b) <= margin ? 'race' : 'count';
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
      <label><span class="air-label">AI 아나운서</span> <output>85%</output>
        <input type="range" aria-label="AI 아나운서" value="85">
      </label>
      <label>배경음악 <output>32%</output>
        <input type="range" aria-label="배경음악" value="32">
      </label>
      <div class="air-library">
        <p class="air-track" role="status"></p>
        <input type="file" accept="audio/mpeg,.mp3" class="air-file" hidden>
        <button type="button" class="air-pick">음악 파일 선택</button>
        <button type="button" class="air-remove" hidden>연결 해제</button>
      </div>
      <p>음악은 이 브라우저에만 저장돼요. 음량을 0%로 내리면 해당 소리만 꺼져요.</p>
      <details class="air-library air-voice">
        <summary>직접 녹음한 안내 음성 쓰기</summary>
        <p>방송을 끄고 직접 녹음했거나 앱에서 쓸 수 있는 파일을 골라 주세요. 새로고침하면 기본 음성으로 돌아가요.</p>
        <details><summary>파일 이름과 녹음할 문장</summary>
          <p>MP3 또는 WAV · 파일당 3MB, 15초 이내. 당선 멘트는 “최종 개표 결과입니다”로 시작하고 약 2초 뒤 기호를 읽어 주세요. 두 기호를 꼭 확인하세요.</p>
          <ul></ul>
        </details>
        <input type="file" class="air-recordings" accept=".mp3,.wav" multiple hidden>
        <p class="air-track air-feedback" role="status">기본 AI 음성</p>
        <button type="button" class="air-import">녹음 15개 선택</button>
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
  let recordings = null;
  const choose = $('.air-import'), resetVoice = $('.air-reset');
  const input = $('.air-recordings'), status = $('.air-feedback');
  const voices = Object.keys(text);
  for (const key of voices) {
    const li = document.createElement('li');
    li.textContent = key + '.mp3 · ' + text[key];
    $('.air-voice ul').append(li);
  }
  // Verify the full set before switching. Never change an active broadcast.
  choose.onclick = () => input.click();
  resetVoice.onclick = () => {
    recordings = null;
    status.textContent = '기본 AI 음성';
    display();
    choose.focus();
  };
  input.onchange = async () => {
    const list = Array.from(input.files);
    input.value = '';
    if (enabled || closed || toggle.disabled || !list.length) return;
    toggle.disabled = choose.disabled = resetVoice.disabled = true;
    const next = new Map();
    let filename = '';
    status.textContent = '녹음 확인 중…';
    try {
      const items = new Map();
      for (const file of list) {
        const match = /^([a-z0-9]+)\.(mp3|wav)$/i.exec(file.name);
        const key = match?.[1].toLowerCase();
        if (!voices.includes(key) || items.has(key)) {
          status.textContent = '이름이 다르거나 중복돼요. ' + file.name;
          return;
        }
        items.set(key, file);
      }
      const missing = voices.filter(key => !items.has(key));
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
      if (!closed) {
        recordings = next;
        status.textContent = '녹음 15개 연결됨 · 이번 화면만';
      }
    } catch {
      status.textContent = '파일과 길이를 확인해 주세요. ' + filename;
    } finally {
      if (!closed) {
        toggle.disabled = false;
        if (recordings !== next) status.textContent += recordings ? ' · 이전 녹음 유지' : ' · 기본 음성 유지';
        display();
      }
    }
  };
  let ctx, bed, mic, track, speech, cueId = 0, enabled = false, offline = false, closed = false;
  let lastSide = 0;
  let finalPlayed = false, queued = '';
  let stage = '', progress = 0, current = '', lastTalk = -Infinity;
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
    intro.hidden = true;
    host.classList.remove('air-opening');
  }
  // Each result recording has the same 1.95 s lead-in before the team call.
  const resultLeadMs = 1950;
  function reveal() {
    if (!+voice.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    intro.hidden = false;
    host.classList.add('air-opening');
    revealDeadline = performance.now() + 3000;
    revealTimer = setTimeout(() => { endIntro(); display(); }, 3000);
  }

  function display() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.querySelector('span').textContent = !enabled ? '방송 켜기' : !audible() ? '소리 대기' : '소리 끄기';
    choose.disabled = resetVoice.disabled = enabled || toggle.disabled;
    resetVoice.hidden = !recordings;
    const label = recordings ? '내 녹음' : 'AI 음성';
    const title = recordings ? '직접 녹음한 안내 음성' : 'AI 아나운서';
    voice.setAttribute('aria-label',title);
    $('.air-label').textContent = title;
    $('.air-short').textContent = caption.querySelector('strong').textContent = label;
    toggle.setAttribute('aria-label', enabled ? '방송 소리 끄기' : '방송 켜기 · ' + label + '과 배경음악');
    dock.classList.toggle('on-air', enabled);
    caption.hidden = !current || !+voice.value;
    caption.querySelector('span').textContent = intro.hidden ? (text[current] || '') : '최종 개표 결과입니다';
  }
  function levels() {
    if (!ctx || ctx.state === "closed") return;
    const talking = speech && +voice.value > 0;
    const volume = !audible() ? 0 : music.value / 100 * (isFinal() ? 1.24 : moment === 'review' ? .62 : 1);
    mic.gain.setTargetAtTime(voice.value / 100, ctx.currentTime, .015);
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(volume * (talking ? .24 : 1), ctx.currentTime, !audible() ? .012 : talking ? .045 : .26);
  }
  for (const slider of [voice, music]) slider.oninput = () => {
    slider.parentNode.querySelector('output').textContent = slider.value + '%';
    if (slider === voice && !+voice.value) stopVoice();
    levels(); display();
  };

  function stopVoice() {
    queued = '';
    endIntro();
    cueId++;
    if (speech) { speech.onended = null; speech.stop(); speech = null; }
    current = '';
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
    if (recordings) return Promise.resolve(recordings.get(key));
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
    node.connect(mic);
    node.start(ctx.currentTime + delay);
    return node;
  }
  const scoreStatus = $('.air-library:not(.air-voice) .air-track'), picker = $('.air-file'), remove = $('.air-remove');
  let pack, pending, revision = 0, moment = '', temporary = false;
  function describeMusic(message) {
    scoreStatus.textContent = message || (pack ?
      (temporary ? '이번 화면만' : '이 기기') + ' · ' + (track ? cuesheet[track.key].title : '음악 준비됨') :
      '개표방송-음악01.mp3를 선택해 주세요.');
    remove.hidden = !pack;
    $('.air-pick').textContent = pack ? '파일 바꾸기' : '음악 파일 선택';
  }

  function prepareAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mic = ctx.createGain(); bed = ctx.createGain();
    mic.gain.value = bed.gain.value = 0;
    mic.connect(ctx.destination); bed.connect(ctx.destination);
  }

  async function selectMusic(source, remember) {
    const version = ++revision;
    try {
      const file = await source;
      if (!file || closed || version !== revision) return;
      if (file.size > 12000000) throw Error();
      prepareAudio();
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      if (closed || version !== revision) return;
      if (Math.abs(decoded.duration - cuesheet.victory.end) > .15) throw Error();
      if (track && !isFinal()) fadeOut(.2);
      pack = decoded;
      temporary = false;
      if (remember) {
        try { await musicStore(file); } catch { temporary = true; }
      }
      if (closed || version !== revision) return;
      describeMusic();
      if (!isFinal()) score();
    } catch {
      if (closed || version !== revision) return;
      describeMusic('개표방송-음악01.mp3 파일을 선택해 주세요.');
    }
  }
  $('.air-pick').onclick = () => picker.click();
  picker.onchange = () => {
    const file = picker.files[0];
    picker.value = '';
    if (file) selectMusic(file,true);
  };
  remove.onclick = async () => {
    revision++;
    fadeOut(.2);
    pack = null;
    describeMusic();
    try { await musicStore(null); } catch { describeMusic('이 브라우저의 저장 설정을 확인해 주세요.'); }
  };
  function restoreMusic() {
    if (pack || pending || revision) return;
    pending = selectMusic(musicStore().catch(()=>null).then(file => {
      if (file || !boothMusic) return file;
      return fetch(boothMusic).then(r => { if (!r.ok) throw Error(); return r.blob(); });
    }),false);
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
    lastTalk = performance.now();
    const buffer = await load(key);
    if (!audible() || id !== cueId || !+voice.value) return;
    if (!buffer) { endIntro(); display(); return warn('안내 음성을 불러오지 못했어요. 방송을 껐다 다시 켜 주세요.'); }
    queued = '';
    current = key;
    const delay = pack && +music.value ? (key === 'ready' ? 1.95 : isFinal() ? .65 : .12) : .12;
    speech = playVoice(buffer, delay);
    if (isFinal() && !intro.hidden) {
      clearTimeout(revealTimer);
      revealTimer = setTimeout(() => { endIntro(); display(); },
        Math.min(delay * 1000 + resultLeadMs, revealDeadline - performance.now()));
    }
    speech.onended = () => {
      if (id !== cueId) return;
      speech = null; current = '';
      levels(); display();
    };
    levels();
    if (delay > .5) {
      // Let the opening or victory sting land before ducking the music.
      bed.gain.setValueAtTime(music.value / 100 * 1.25, ctx.currentTime);
      bed.gain.setTargetAtTime(music.value / 100 * .29, ctx.currentTime + delay - .17, .04);
    }
    display();
  }

  function update(next, ratio, beat, count) {
    const prev = stage;
    stage = next;
    moment = musicFor(stage,count,moment);
    progress = ratio;
    if (stage === 'quiet') { silence(); return; }
    if (!isFinal()) finalPlayed = false;
    if (!audible()) return;
    if (stage !== prev) {
      if (prev.startsWith('win')) silence();
      score();
      if (isFinal()) { finalPlayed = true; speak(stage); reveal(); }
      else if (stage !== 'counting') speak(stage);
      else if (prev === 'ready') speak('start');
      else stopVoice();
      return;
    }
    if(stage !== 'counting') return;
    score();
    const cue = queued || current;
    const sign = count ? Math.sign(count.a-count.b) : 0;
    const left = count ? count.expected-count.total : null;
    if ((cue==='half' && ratio<=.5) || (cue==='late' && ratio<.9) ||
        (cue==='quarter' && ratio<=.25) || (cue==='tie' && count?.a!==count?.b) ||
        (cue==='turn' && sign!==lastSide) || (cue==='close' && left!==0) ||
        (queued==='five' && left!==5) || (queued==='ten' && left!==10)) stopVoice();
    // No narration backlog. A newer tally must never trigger a stale call.
    if (!beat || (beat!=='close' && (speech || queued))) return;
    const interval = beat==='close' ? 0 : ['ten','five','turn'].includes(beat) ? 4800 : 7200;
    if (performance.now()-lastTalk>=interval) { lastSide=sign; speak(beat); }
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
      await ctx.resume();
      // The voice must also work with no music or a slow local file.
      const firstCue = cueId;
      if (pending && !pack && (stage === 'ready' || isFinal())) {
        await Promise.race([pending, new Promise(resolve => setTimeout(resolve,1800))]);
      }
      if (!enabled || closed || firstCue !== cueId) return;
      host.dispatchEvent(new Event('broadcast-start'));
      if (audible() && isFinal()) finalPlayed = true;
      score();
      speak(stage === 'counting' ? (progress ? 'live' : 'start') : stage);
      // Cache the fixed cues on the display, even when it joins midway.
      Object.keys(text).forEach(load);
    } catch {
      enabled = false; silence();
      warn('소리를 켤 수 없어요. 새로고침 후 방송을 다시 켜 주세요.');
    }
  };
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
      files.clear(); recordings = null; pack = null;
    }
  };
};
